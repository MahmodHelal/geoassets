import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { expect, test } from "vitest";

test("T-02 db:reset refuses a non-test URL before connecting even with NODE_ENV=test", async () => {
  const command = promisify(execFile)(process.execPath, ["src/db/cli.ts", "reset"], {
    env: {
      ...process.env,
      DATABASE_URL: "postgresql://localhost:1/geoassets",
      NODE_ENV: "test",
    },
  });
  await expect(command).rejects.toMatchObject({
    code: 1,
    stderr: expect.stringContaining(
      "Refusing to reset a database whose name does not end in _test",
    ),
  });
});
