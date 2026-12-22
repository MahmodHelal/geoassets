// Builds @geoassets/shared before a CLI (admin:create, seed:synthetic) runs from the source tree.
// The app image holds only the built package (no sources, no TypeScript), so there it is skipped.
import { execSync } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const at = (path) =>
  existsSync(fileURLToPath(new URL(`../packages/shared/${path}`, import.meta.url)));
if (at("tsconfig.build.json")) {
  execSync("npm run build --workspace @geoassets/shared", { cwd: root, stdio: "inherit" });
} else if (!at("dist/index.js")) {
  console.error("@geoassets/shared is not built and its sources are not here.");
  process.exit(1);
}
