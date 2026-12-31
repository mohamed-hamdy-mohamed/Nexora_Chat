import { getCommand } from "../commands/registry.js";
import User from "../models/user.model.js";
import HttpError from "../utils/httpError.js";
import { assertMember } from "../utils/memberShip.js";
import { sendMessage } from "./message.service.js";
import { publishNewMessage } from "./publish.service.js";

export const runCommand = async (
  userId: string,
  conversationId: string,
  input: string,
) => {
  await assertMember(conversationId, userId);
  const trimmed = input.trim();
  const [first = "", ...args] = trimmed.split(" ").filter(Boolean);
  const command = getCommand(first.startsWith("/") ? first.slice(1) : first);
  if (!command) throw new HttpError(400, "Unknown command. Type /help");

  const user = await User.findById(userId).select("username").lean();
  if (!user) throw new HttpError(401, "Unauthorized");

  const result = await command.run({
    userId,
    username: user.username,
    conversationId,
    args,
  });
  if (result.kind === "ephemeral")
    return { kind: "ephemeral" as const, text: result.text };
  const message = await sendMessage(conversationId, userId, {
    type: "text",
    text: result.text,
  });
  await publishNewMessage(conversationId, message);
  return { kind: "message" as const, message };
};
