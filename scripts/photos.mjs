// T-27 — PS §14 / ADR-012: photo part of backup and restore. Runs inside the app image
// (node /app/scripts/photos.mjs …) with the photos volume at /data/photos and the backup folder at /backup.
//   backup  <keys.txt> <photoDir> <outDir>    copy every photo_key file, write manifest.json (SHA-256)
//   check   <backupDir>                       the backup is complete and every photo has its checksum
//   restore <backupDir> <photoDir>            copy the backed-up files into an empty photo folder
//   empty   <photoDir>                        exit 1 if the photo folder already holds photos
//   clear   <photoDir>                        delete the photos of a restore that failed
//   verify  <keys.txt> <photoDir> <manifest>  every photo_key resolves to a file with the manifest checksum
import { createHash } from "node:crypto";
import {
  chownSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

const KEY = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png)$/;
const sha256 = (file) => createHash("sha256").update(readFileSync(file)).digest("hex");
const keysOf = (file) =>
  readFileSync(file, "utf8")
    .split(/\r?\n/)
    .map((k) => k.trim())
    .filter(Boolean);
const fail = (msg) => {
  console.error(msg);
  process.exit(1);
};

const [mode, ...args] = process.argv.slice(2);
if (mode === "backup") {
  const [keysFile, photoDir, outDir] = args;
  const keys = keysOf(keysFile);
  const bad = keys.filter((k) => !KEY.test(k));
  if (bad.length) fail(`unexpected photo keys: ${bad.slice(0, 5).join(", ")}`);
  const missing = keys.filter((k) => !existsSync(join(photoDir, k)));
  if (missing.length)
    fail(`${missing.length} photo file(s) missing, e.g. ${missing.slice(0, 5).join(", ")}`);
  mkdirSync(join(outDir, "photos"), { recursive: true });
  const files = {};
  for (const k of keys) {
    copyFileSync(join(photoDir, k), join(outDir, "photos", k));
    files[k] = sha256(join(outDir, "photos", k));
  }
  writeFileSync(
    join(outDir, "manifest.json"),
    JSON.stringify({ count: keys.length, files }, null, 2),
  );
  console.log(`photos: ${keys.length} copied, manifest written`);
} else if (mode === "check") {
  const [backupDir] = args;
  for (const f of ["db.dump", "counts.json", "manifest.json"])
    if (!existsSync(join(backupDir, f)) || statSync(join(backupDir, f)).size === 0)
      fail(`the backup is incomplete: ${f} is missing or empty`);
  const { count, files } = JSON.parse(readFileSync(join(backupDir, "manifest.json"), "utf8"));
  const names = Object.keys(files);
  const bad = names.filter((k) => {
    const file = join(backupDir, "photos", k);
    return !KEY.test(k) || !existsSync(file) || sha256(file) !== files[k];
  });
  if (bad.length || names.length !== count)
    fail(
      `the backup is damaged: ${bad.length} photo(s) missing or changed, e.g. ${bad.slice(0, 5).join(", ")}`,
    );
  console.log(`backup check OK: ${names.length} photo(s) match the manifest`);
} else if (mode === "clear") {
  const [photoDir] = args;
  const names = readdirSync(photoDir).filter((f) => KEY.test(f));
  for (const f of names) rmSync(join(photoDir, f));
  console.log(`photos: ${names.length} removed`);
} else if (mode === "empty") {
  const [photoDir] = args;
  const existing = readdirSync(photoDir).filter((f) => KEY.test(f));
  if (existing.length)
    fail(
      `the photo folder is not empty (${existing.length} photos); restore needs an empty system (docker compose down -v)`,
    );
  console.log("photo folder is empty");
} else if (mode === "restore") {
  const [backupDir, photoDir] = args;
  const existing = readdirSync(photoDir).filter((f) => KEY.test(f));
  if (existing.length)
    fail(
      `the photo folder is not empty (${existing.length} photos); restore needs an empty system`,
    );
  const src = join(backupDir, "photos");
  const names = existsSync(src) ? readdirSync(src).filter((f) => KEY.test(f)) : [];
  // When run as root, the restored files go to the photo folder's owner (the app user).
  const { uid, gid } = statSync(photoDir);
  for (const f of names) {
    copyFileSync(join(src, f), join(photoDir, f));
    if (process.getuid?.() === 0) chownSync(join(photoDir, f), uid, gid);
  }
  console.log(`photos: ${names.length} restored`);
} else if (mode === "verify") {
  const [keysFile, photoDir, manifestFile] = args;
  const { files } = JSON.parse(readFileSync(manifestFile, "utf8"));
  const keys = keysOf(keysFile);
  const problems = [];
  for (const k of keys) {
    const file = join(photoDir, k);
    if (!existsSync(file)) problems.push(`${k}: no file`);
    else if (files[k] !== sha256(file)) problems.push(`${k}: checksum differs`);
  }
  if (keys.length !== Object.keys(files).length)
    problems.push(`photo_key count ${keys.length} ≠ manifest ${Object.keys(files).length}`);
  if (problems.length) fail(`photo check FAILED:\n  ${problems.slice(0, 20).join("\n  ")}`);
  console.log(
    `photo check OK: ${keys.length} photo_key(s), every file present with the manifest SHA-256`,
  );
} else {
  fail("usage: photos.mjs backup|check|empty|restore|clear|verify …");
}
