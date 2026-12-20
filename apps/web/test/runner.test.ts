import { expect, test } from "vitest";

test("T-01 runs the web suite in Vitest", () => {
  expect(process.env.VITEST).toBe("true");
});
