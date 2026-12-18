import { useCallback, useEffect, useSyncExternalStore } from "react";
import { useMe } from "@/features/auth";
import {
  deletePushSubscription,
  getPushPublicKey,
  subscribePush,
  type PushSubscriptionBody,
} from "./api";

const NOTIFICATION_SOUND_KEY = "nexora-notification-sound";
const PUSH_DISABLED_KEY = "nexora-push-disabled";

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

  try {
    await deletePushSubscription(subscription.endpoint);
  } finally {
    await subscription.unsubscribe();
  }
}

function errorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Unable to update notification settings.";
}

function isPushDisabledByUser(): boolean {
  try {
    return localStorage.getItem(PUSH_DISABLED_KEY) === "1";
  } catch {
    return false;
  }
}

function setPushDisabledByUser(disabled: boolean): void {
  try {
    if (disabled) localStorage.setItem(PUSH_DISABLED_KEY, "1");
    else localStorage.removeItem(PUSH_DISABLED_KEY);
  } catch {
    // Storage can be blocked; the subscription itself still changes.
  }
}

export function clearPushDisabledPreference(): void {
  setPushDisabledByUser(false);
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

type PushSnapshot = {
  permission: NotificationPermission;
  isSubscribed: boolean;
  isBusy: boolean;
  error: string | null;
};

const pushListeners = new Set<() => void>();
const pushNotSynced = Symbol("push-not-synced");

let pushSnapshot: PushSnapshot = {
  permission:
    typeof window !== "undefined" && isPushSupported()
      ? Notification.permission
      : "default",
  isSubscribed: false,
  isBusy: false,
  error: null,
};
let pushSyncGeneration = 0;
let pushUserAction = 0;
let syncedUserId: string | typeof pushNotSynced = pushNotSynced;
let pushSyncPromise: Promise<void> | null = null;

function emitPushState(patch: Partial<PushSnapshot>) {
  pushSnapshot = { ...pushSnapshot, ...patch };
  for (const listener of pushListeners) listener();
}

function subscribePushState(listener: () => void) {
  pushListeners.add(listener);
  return () => {
    pushListeners.delete(listener);
  };
}

function getPushSnapshot() {
  return pushSnapshot;
}

async function syncPushSubscription(
  userId: string | undefined,
  generation: number,
  actionAtStart: number,
) {
  if (!isPushSupported()) return;
  if (generation !== pushSyncGeneration || pushUserAction !== actionAtStart) {
    return;
  }

  emitPushState({ permission: Notification.permission });
  const registration = await getPushRegistration();
  if (generation !== pushSyncGeneration || pushUserAction !== actionAtStart) {
    return;
  }

  const subscription = await registration.pushManager.getSubscription();
  if (generation !== pushSyncGeneration || pushUserAction !== actionAtStart) {
    return;
  }

  emitPushState({
    permission: Notification.permission,
    isSubscribed: Boolean(subscription),
  });

  if (
    userId &&
    Notification.permission === "granted" &&
    !subscription &&
    !isPushDisabledByUser()
  ) {
    await ensurePushSubscription(registration);
    if (generation !== pushSyncGeneration || pushUserAction !== actionAtStart) {
      return;
    }
    emitPushState({ isSubscribed: true });
  }
}

function syncPushState(userId: string | undefined) {
  const key = userId ?? "";
  if (syncedUserId === key && pushSyncPromise) return pushSyncPromise;

  const generation = ++pushSyncGeneration;
  const actionAtStart = pushUserAction;
  syncedUserId = key;
  const promise = syncPushSubscription(userId, generation, actionAtStart).then(
    () => undefined,
    (error: unknown) => {
      if (generation !== pushSyncGeneration) return;
      syncedUserId = pushNotSynced;
      emitPushState({ error: errorMessage(error) });
    },
  );
  pushSyncPromise = promise;
  return promise;
}

export function usePushNotifications() {
  const { data: me } = useMe();
  const supported = isPushSupported();
  const { permission, isSubscribed, isBusy, error } = useSyncExternalStore(
    subscribePushState,
    getPushSnapshot,
    getPushSnapshot,
  );

  useEffect(() => {
    if (!supported) return;
    void syncPushState(me?.id);
  }, [me?.id, supported]);

  const enable = useCallback(async () => {
    if (!supported) return;

    pushUserAction += 1;
    emitPushState({ isBusy: true, error: null });
    try {
      const nextPermission = await Notification.requestPermission();
      emitPushState({ permission: nextPermission });
      if (nextPermission !== "granted") return;

      setPushDisabledByUser(false);
      const registration = await getPushRegistration();
      await subscribeAndPost(registration);
      emitPushState({ isSubscribed: true });
    } catch (caught) {
      emitPushState({ error: errorMessage(caught) });
    } finally {
      emitPushState({ isBusy: false });
    }
  }, [supported]);

  const disable = useCallback(async () => {
    pushUserAction += 1;
    emitPushState({ isBusy: true, error: null });
    setPushDisabledByUser(true);
    try {
      await disablePushNotifications();
      emitPushState({ isSubscribed: false });
    } catch (caught) {
      emitPushState({ error: errorMessage(caught) });
      try {
        const registration = await getPushRegistration();
        const subscription = await registration.pushManager.getSubscription();
        emitPushState({ isSubscribed: Boolean(subscription) });
        if (subscription) setPushDisabledByUser(false);
      } catch {
        // The error above is the one to show.
      }
    } finally {
      emitPushState({ isBusy: false });
    }
  }, []);

  const sendTestNotification = useCallback(async () => {
    emitPushState({ error: null });
    try {
      const registration = await getPushRegistration();
      await registration.showNotification("Nexora", {
        body: "This is a test notification.",
        icon: "/icons/icon-192.png",
        badge: "/icons/badge-72.png",
        tag: "nexora-test",
      });
    } catch (caught) {
      emitPushState({ error: errorMessage(caught) });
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
