import { expect, test } from "vitest";

test("T-01 runs the api suite in Vitest", () => {
  expect(process.env.VITEST).toBe("true");
});
