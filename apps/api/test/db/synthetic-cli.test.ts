import { describe, expect, test } from "vitest";
import { parseSyntheticArgs } from "../../src/cli/synthetic.ts";

describe("T-24 seed:synthetic arguments", () => {
  test("--assets required, --seed defaults to 1", () => {
    expect(parseSyntheticArgs(["--assets", "10000"])).toEqual({ assets: 10000, seed: 1 });
    expect(parseSyntheticArgs(["--assets", "5", "--seed", "9"])).toEqual({ assets: 5, seed: 9 });
  });
  test.each([
    [[]],
    [["--assets", "0"]],
    [["--assets", "1.5"]],
    [["--assets", "x"]],
    [["--assets", "3", "--rows", "2"]],
  ])("refused: %j", (args) => expect(() => parseSyntheticArgs(args)).toThrow());
});
