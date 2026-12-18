import { apiClient } from "@/lib/api-client";

export type PushSubscriptionBody = {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
};

export async function getPushPublicKey(): Promise<string> {
  const { data } = await apiClient.get<{ publicKey: string }>(
    "/push/public-key",
  );
  return data.publicKey;
}

export async function subscribePush(
  subscription: PushSubscriptionBody,
): Promise<void> {
  await apiClient.post("/push/subscribe", subscription);
}

export async function deletePushSubscription(endpoint: string): Promise<void> {
  await apiClient.delete("/push/subscribe", { data: { endpoint } });
}
