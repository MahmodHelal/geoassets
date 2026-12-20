import { randomUUID } from "node:crypto";
import { mkdir, readdir, readFile, stat, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import type { Kysely } from "kysely";
import type { DB } from "../../db/types.ts";
import { Problem } from "../../platform/problem.ts";

/** BRL-08 / DEC-22: one photo, JPG or PNG, at most 5 MB (5,242,880 bytes; shared limit). */
export { MAX_PHOTO_BYTES } from "@geoassets/shared";
const ORPHAN_AGE_MS = 3_600_000; // FD F-04: only files older than one hour are orphans
const KEY = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png)$/;

export type PhotoType = "image/jpeg" | "image/png";
export type ProcessedPhoto = { data: Buffer; type: PhotoType; ext: "jpg" | "png" };

/** ADR-011: the type comes from the content (magic bytes), never from the name or the declared type. */
function sniff(buf: Buffer): PhotoType | undefined {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (buf.length >= 8 && png.every((b, i) => buf[i] === b)) return "image/png";
  return undefined;
}

/**
 * ADR-011 / DEC-83: re-encode in the same format after rotating to the EXIF orientation,
 * with no metadata (GPS included); JPEG quality 85, PNG lossless; no resizing.
 */
export async function processPhoto(input: Buffer): Promise<ProcessedPhoto> {
  const type = sniff(input);
  if (!type) throw new Problem(415, "photo_type");
  try {
    const img = sharp(input).rotate(); // apply orientation; sharp keeps no metadata unless asked
    return type === "image/jpeg"
      ? { data: await img.jpeg({ quality: 85, mozjpeg: false }).toBuffer(), type, ext: "jpg" }
      : { data: await img.png().toBuffer(), type, ext: "png" };
  } catch {
    throw new Problem(415, "photo_type"); // right magic bytes but not a decodable image
  }
}

export type PhotoStore = {
  dir: string;
  /** Writes under a new random name and returns that name (the photo key). */
  write(photo: ProcessedPhoto): Promise<string>;
  read(key: string): Promise<Buffer>;
  /** Deletes a file; a missing file is not an error. */
  remove(key: string): Promise<void>;
  list(): Promise<{ key: string; modifiedMs: number }[]>;
};

export function createPhotoStore(dir: string): PhotoStore {
  const path = (key: string) => {
    if (!KEY.test(key)) throw new Error("invalid photo key"); // no user-controlled paths
    return join(dir, key);
  };
  return {
    dir,
    async write(photo) {
      await mkdir(dir, { recursive: true });
      const key = `${randomUUID()}.${photo.ext}`;
      await writeFile(path(key), photo.data, { flag: "wx" });
      return key;
    },
    read: (key) => readFile(path(key)),
    async remove(key) {
      await unlink(path(key)).catch((error: NodeJS.ErrnoException) => {
        if (error.code !== "ENOENT") throw error;
      });
    },
    async list() {
      const names = await readdir(dir).catch((error: NodeJS.ErrnoException) => {
        if (error.code === "ENOENT") return [] as string[];
        throw error;
      });
      const keys = names.filter((n) => KEY.test(n));
      return Promise.all(
        keys.map(async (key) => ({ key, modifiedMs: (await stat(join(dir, key))).mtimeMs })),
      );
    },
  };
}

/**
 * FD F-04: delete files no asset row references (active or deleted) that are older than one hour,
 * left by a crash between the file write and the commit. Runs at start-up and once a day.
 */
export async function reconcilePhotos(
  db: Kysely<DB>,
  store: PhotoStore,
  now = Date.now(),
): Promise<string[]> {
  const files = await store.list();
  if (files.length === 0) return [];
  const rows = await db
    .selectFrom("assets")
    .select("photo_key")
    .where("photo_key", "is not", null)
    .execute();
  const referenced = new Set(rows.map((r) => r.photo_key));
  const orphans = files
    .filter((f) => !referenced.has(f.key) && now - f.modifiedMs > ORPHAN_AGE_MS)
    .map((f) => f.key);
  for (const key of orphans) await store.remove(key);
  return orphans;
}
