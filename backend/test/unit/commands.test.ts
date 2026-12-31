// test/commands.test.ts
import { describe, expect, it } from "vitest";
import "../../src/commands/index.js";
import { parseDice } from "../../src/commands/builtin.js";
import {
  getCommand,
  listCommands,
  register,
} from "../../src/commands/registry.js";

describe("parseDice", () => {
  it("defaults to 1d6", () =>
    expect(parseDice()).toEqual({ count: 1, sides: 6 }));
  it("parses 2d6", () =>
    expect(parseDice("2D6")).toEqual({ count: 2, sides: 6 }));
  it.each([
    "0d6",
    "11d6",
    "2d1",
    "2d1001",
    "abc",
    "2d",
    "d6",
    "2d6d3",
    "1.5d6",
  ])("rejects %s", (value) => {
    expect(parseDice(value)).toBeNull();
  });
});

describe("registry", () => {
  it("finds built-in commands case-insensitively", () => {
    for (const name of ["help", "roll", "coin", "ROLL"])
      expect(getCommand(name)).toBeDefined();
  });
  it("rejects duplicate names", () => {
    expect(() => register(getCommand("roll")!)).toThrow();
  });
  it("does not expose the run function", () => {
    expect(listCommands().every((c) => !("run" in c))).toBe(true);
  });
});
