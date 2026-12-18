import { createRequire } from "node:module";
import { env } from "../config/env.js";
import PushSubscription from "../models/push-subscription.js";
import { BrowserSubscription, PushPayload } from "../types/push.js";

const require = createRequire(import.meta.url);
const webpush = require("web-push") as typeof import("web-push");

const pushEnabled = Boolean(env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY);
if (pushEnabled) {
  webpush.setVapidDetails(
    env.VAPID_SUBJECT,
    env.VAPID_PUBLIC_KEY,
    env.VAPID_PRIVATE_KEY,
  );
}
// One browser = one subscription. If the same browser signs in as another user, it moves to him.
export const saveSubscription = (
  userId: string,
  subscription: BrowserSubscription,
  userAgent?: string,
) =>
  PushSubscription.findOneAndUpdate(
    { endpoint: subscription.endpoint },
    { userId, keys: subscription.keys, userAgent },
    { upsert: true },
  );

export const removeSubscription = (userId: string, endpoint: string) =>
  PushSubscription.deleteOne({ userId, endpoint });

export const sendPushToUser = async (userId: string, payload: PushPayload) => {
  if (!pushEnabled) return;
  const subscriptions = await PushSubscription.find({ userId }).lean();

  await Promise.all(
    subscriptions.map(async (subscription) => {
      const keys = subscription.keys;
      if (!keys) return;

      try {
        await webpush.sendNotification(
          {
            endpoint: subscription.endpoint,
            keys,
          },
          JSON.stringify(payload),
          {
            TTL: 60 * 60,
          },
        );
      } catch (error: any) {
        if (error.statusCode === 404 || error.statusCode === 410) {
          await PushSubscription.deleteOne({ _id: subscription._id });
        } else {
          console.error("Push failed:", error.statusCode ?? error.message);
        }
      }
    }),
  );
};
