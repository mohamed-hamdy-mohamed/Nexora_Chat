import { useCallback, useEffect, useState } from "react";
import { useMe } from "@/features/auth";
import {
  deletePushSubscription,
  getPushPublicKey,
  subscribePush,
  type PushSubscriptionBody,
} from "./api";

const NOTIFICATION_SOUND_KEY = "nexora-notification-sound";

let registrationPromise: Promise<ServiceWorkerRegistration> | null = null;

function isPushSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

function getPushRegistration(): Promise<ServiceWorkerRegistration> {
  if (!isPushSupported()) {
    return Promise.reject(new Error("Push notifications are not supported."));
  }

  registrationPromise ??= navigator.serviceWorker.register("/sw.js");
  return registrationPromise;
}

export function urlBase64ToUint8Array(
  base64url: string,
): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64url.length % 4)) % 4);
  const base64 = (base64url + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  const output = new Uint8Array(raw.length);

  for (let index = 0; index < raw.length; index += 1) {
    output[index] = raw.charCodeAt(index);
  }

  return output;
}

function subscriptionBody(
  subscription: PushSubscription,
): PushSubscriptionBody {
  const json = subscription.toJSON();
  const p256dh = json.keys?.p256dh;
  const auth = json.keys?.auth;

  if (!json.endpoint || !p256dh || !auth) {
    throw new Error("Push subscription is missing encryption keys.");
  }

  return {
    endpoint: json.endpoint,
    keys: { p256dh, auth },
  };
}

async function subscribeAndPost(
  registration: ServiceWorkerRegistration,
): Promise<PushSubscription> {
  const publicKey = await getPushPublicKey();
  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(publicKey),
  });

  try {
    await subscribePush(subscriptionBody(subscription));
  } catch (error) {
    await subscription.unsubscribe();
    throw error;
  }

  return subscription;
}

async function ensurePushSubscription(
  registration: ServiceWorkerRegistration,
): Promise<PushSubscription> {
  const existing = await registration.pushManager.getSubscription();
  return existing ?? subscribeAndPost(registration);
}

export async function disablePushNotifications(): Promise<void> {
  if (!isPushSupported()) return;

  const registration = await getPushRegistration();
  const subscription = await registration.pushManager.getSubscription();
  if (!subscription) return;

  await deletePushSubscription(subscription.endpoint);
  await subscription.unsubscribe();
}

function errorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Unable to update notification settings.";
}

function readNotificationSound(): boolean {
  try {
    return localStorage.getItem(NOTIFICATION_SOUND_KEY) !== "off";
  } catch {
    return true;
  }
}

export function isNotificationSoundEnabled(): boolean {
  return readNotificationSound();
}

export function setNotificationSound(enabled: boolean): void {
  localStorage.setItem(NOTIFICATION_SOUND_KEY, enabled ? "on" : "off");
}

export function playNotificationPing(): void {
  if (!isNotificationSoundEnabled()) return;

  const context = new AudioContext();
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const now = context.currentTime;

  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(880, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.12, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.onended = () => {
    void context.close();
  };

  const start = () => {
    oscillator.start(now);
    oscillator.stop(now + 0.15);
  };

  if (context.state === "suspended") {
    void context.resume().then(start, () => {
      void context.close();
    });
  } else {
    start();
  }
}

export function usePushNotifications() {
  const { data: me } = useMe();
  const supported = isPushSupported();
  const [permission, setPermission] = useState<NotificationPermission>(
    supported ? Notification.permission : "default",
  );
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!supported) return;

    let cancelled = false;
    setPermission(Notification.permission);
    void getPushRegistration()
      .then(async (registration) => {
        const subscription = await registration.pushManager.getSubscription();
        if (cancelled) return;

        setIsSubscribed(Boolean(subscription));
        if (me?.id && Notification.permission === "granted" && !subscription) {
          await ensurePushSubscription(registration);
          if (!cancelled) setIsSubscribed(true);
        }
      })
      .catch((caught) => {
        if (!cancelled) setError(errorMessage(caught));
      });

    return () => {
      cancelled = true;
    };
  }, [me?.id, supported]);

  const enable = useCallback(async () => {
    if (!supported) return;

    setIsBusy(true);
    setError(null);
    try {
      const nextPermission = await Notification.requestPermission();
      setPermission(nextPermission);
      if (nextPermission !== "granted") return;

      const registration = await getPushRegistration();
      await subscribeAndPost(registration);
      setIsSubscribed(true);
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setIsBusy(false);
    }
  }, [supported]);

  const disable = useCallback(async () => {
    setIsBusy(true);
    setError(null);
    try {
      await disablePushNotifications();
      setIsSubscribed(false);
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setIsBusy(false);
    }
  }, []);

  const sendTestNotification = useCallback(async () => {
    setError(null);
    try {
      const registration = await getPushRegistration();
      await registration.showNotification("Nexora", {
        body: "This is a test notification.",
        icon: "/icons/icon-192.png",
        badge: "/icons/badge-72.png",
        tag: "nexora-test",
      });
    } catch (caught) {
      setError(errorMessage(caught));
    }
  }, []);

  return {
    supported,
    permission,
    isSubscribed,
    isBusy,
    error,
    enable,
    disable,
    sendTestNotification,
  };
}
