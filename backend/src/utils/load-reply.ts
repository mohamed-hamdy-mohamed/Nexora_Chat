import { Types } from "mongoose";
import { MessageReply } from "../types/message.js";
import Message from "../models/message.model.js";

const SNIPPET_LENGTH = 100;
// Builds the quoted message of every message that replies to another one (one query for the page).
// viewerId is optional: when given, messages the viewer deleted for himself show as deleted.
export const loadReplies = async (
  messages: { replyTo?: Types.ObjectId | null }[],
  viewerId?: string,
): Promise<Map<string, MessageReply>> => {
  const ids = [
    ...new Set(
      messages.flatMap((m) => (m.replyTo ? [m.replyTo.toString()] : [])),
    ),
  ];
  if (ids.length === 0) return new Map();

  const originals = await Message.find({ _id: { $in: ids } })
    .select("senderId type text deletedAt hiddenFor")
    .lean();

  return new Map(
    originals.map((o): [string, MessageReply] => {
      const gone =
        Boolean(o.deletedAt) ||
        (viewerId !== undefined &&
          Boolean(o.hiddenFor?.some((id) => id.toString() === viewerId)));

      return [
        o._id.toString(),
        {
          id: o._id.toString(),
          senderId: o.senderId.toString(),
          type: o.type ?? "",
          snippet: gone ? "" : (o.text ?? "").slice(0, SNIPPET_LENGTH),
          deleted: gone,
        },
      ];
    }),
  );
};
