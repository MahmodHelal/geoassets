import { expect, test } from "vitest";

test("T-01 runs the shared suite in Vitest", () => {
  expect(process.env.VITEST).toBe("true");
});
