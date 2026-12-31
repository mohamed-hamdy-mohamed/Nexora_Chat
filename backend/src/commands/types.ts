export type CommandContext = {
  userId: string;
  username: string;
  conversationId: string;
  args: string[];
};

export type CommandResult =
  | { kind: "ephemeral"; text: string }
  | { kind: "message"; text: string };

export type Command = {
  name: string;
  summary: string;
  usage: string;
  run: (ctx: CommandContext) => CommandResult | Promise<CommandResult>;
};
