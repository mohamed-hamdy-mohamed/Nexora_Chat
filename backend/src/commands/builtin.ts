import { randomInt } from "node:crypto";
import { Command } from "./types.js";
import { listCommands } from "./registry.js";

export const parseDice = (input = "1d6") => {
  const parts = input.toLowerCase().split("d");
  if (parts.length !== 2) return null;

  const count = Number(parts[0]);
  const sides = Number(parts[1]);

  const valid =
    Number.isInteger(count) &&
    Number.isInteger(sides) &&
    count >= 1 &&
    count <= 10 &&
    sides >= 2 &&
    sides <= 100;
  return valid ? { count, sides } : null;
};

export const roll: Command = {
  name: "roll",
  summary: "Roll Dice",
  usage: "/roll 2d6",
  run: ({ username, args }) => {
    const dice = parseDice(args[0]);
    if (!dice)
      return {
        kind: "ephemeral",
        text: "Usage: /roll 2d6 (1 to 10 dice, 2 to 1000 sides)",
      };

    const rolls = Array.from({ length: dice.count }, () =>
      randomInt(1, dice.sides + 1),
    );
    const total = rolls.reduce((sum, n) => sum + n, 0);
    const detail = dice.count > 1 ? ` (${rolls.join(" + ")})` : "";
    return {
      kind: "message",
      text: `🎲 ${username} rolled ${dice.count}d${dice.sides}: ${total}${detail}`,
    };
  },
};

export const coin: Command = {
  name: "coin",
  summary: "Flip a coin",
  usage: "/coin",
  run: ({ username }) => ({
    kind: "message",
    text: `🪙 ${username} flipped a coin: ${randomInt(2) === 0 ? "Heads" : "Tails"}`,
  }),
};

export const help: Command = {
  name: "help",
  summary: "Show available commands",
  usage: "/help",
  run: () => ({
    kind: "ephemeral",
    text: listCommands()
      .map((c) => `${c.usage} - ${c.summary}`)
      .join("\n"),
  }),
};
