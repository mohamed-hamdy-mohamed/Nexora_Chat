import { Command } from "./types.js";

const commands = new Map<string, Command>();

export const register = (command: Command) => {
  if (commands.has(command.name))
    throw new Error(`Duplicate command: ${command.name}`);

  commands.set(command.name, command);
};

export const getCommand = (name: string) => {
  return commands.get(name.toLowerCase());
};

export const listCommands = () => {
  return [...commands.values()]
    .map(({ name, summary, usage }) => ({
      name,
      summary,
      usage,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
};
