import { createDb } from "../db/index.ts";
import { seedSynthetic } from "../db/seed/synthetic.ts";

/**
 * T-24: `npm run seed:synthetic -- --assets 10000 [--seed 1]` (PS §13). Writes into DATABASE_URL and
 * PHOTO_DIR; refuses a database that already has categories or assets.
 */
export function parseSyntheticArgs(args: string[]): { assets: number; seed: number } {
  const value = (flag: string, fallback?: number) => {
    const i = args.indexOf(flag);
    if (i === -1) {
      if (fallback === undefined) throw new Error(`${flag} is required`);
      return fallback;
    }
    const n = Number(args[i + 1]);
    if (!Number.isInteger(n) || n < 1) throw new Error(`${flag} must be a positive whole number`);
    return n;
  };
  const known = new Set(["--assets", "--seed"]);
  for (let i = 0; i < args.length; i += 2) {
    if (!known.has(args[i]!)) throw new Error(`Unknown option ${args[i]}`);
  }
  return { assets: value("--assets"), seed: value("--seed", 1) };
}

if (import.meta.main) {
  const USAGE = "Usage: npm run seed:synthetic -- --assets <N> [--seed <S>]";
  let opts: { assets: number; seed: number };
  try {
    opts = parseSyntheticArgs(process.argv.slice(2));
  } catch (e) {
    console.error(`${(e as Error).message}\n${USAGE}`);
    process.exit(2);
  }
  const db = createDb();
  try {
    const s = await seedSynthetic(db, { ...opts, photoDir: process.env.PHOTO_DIR ?? "./photos" });
    console.log(
      [
        `Synthetic data loaded in ${(s.ms / 1000).toFixed(1)} s (seed ${opts.seed}).`,
        `  assets: ${s.assets} (active ${s.assets - s.deleted}, deleted ${s.deleted}, with photo ${s.photos}, 5–15 m neighbours ${s.clustered})`,
        `  active by status: good ${s.byStatus.good}, needs maintenance ${s.byStatus.needs_maintenance}, out of service ${s.byStatus.out_of_service}`,
        `  categories: ${s.categories}; accounts: ${s.users} (3 Administrators, passwords random and unknown)`,
      ].join("\n"),
    );
  } catch (e) {
    console.error((e as Error).message);
    process.exitCode = 1;
  } finally {
    await db.destroy();
  }
}
