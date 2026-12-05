import User from "../models/user.model.js";
import { createSystemMessage } from "./system-message.js";

export const usernamesOf = async (ids: string[]) =>
  (
    await User.find({ _id: { $in: ids } })
      .select("username")
      .lean()
  ).map((u) => u.username);

export const joinNames = (names: string[]) =>
  names.length < 2
    ? (names[0] ?? "")
    : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;

export const announce = async (
  conversationId: string,
  actorId: string,
  describe: (actor: string) => string,
) => {
  const [actor] = await usernamesOf([actorId]);
  return createSystemMessage(
    conversationId,
    actorId,
    describe(actor ?? "Someone"),
  );
};
