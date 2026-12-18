// Nexora service worker: shows push notifications and opens the right chat when one is clicked.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim()),
);

const APP_ICON = new URL("/icons/icon-192.png", self.location.origin).href;
const APP_BADGE = new URL("/icons/badge-72.png", self.location.origin).href;

// One chain per conversation so two arrivals can't close each other's banners.
const showQueues = new Map();

function enqueueShow(key, task) {
  const queueKey = key || "nexora";
  const previous = showQueues.get(queueKey) ?? Promise.resolve();
  const run = previous.then(task, task);
  showQueues.set(
    queueKey,
    run.then(
      () => {},
      () => {},
    ),
  );
  return run;
}

function textOf(value) {
  return typeof value === "string" ? value.trim() : "";
}

function parsePushData(event) {
  try {
    const parsed = event.data ? event.data.json() : {};
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function isIOS() {
  const ua = self.navigator?.userAgent ?? "";
  return /iPhone|iPad|iPod/.test(ua);
}

function senderTitle(value) {
  return textOf(value).replace(/\b[a-z]/g, (letter) =>
    letter.toUpperCase(),
  );
}

function notificationTitle(data) {
  const sender = senderTitle(data.senderName);
  if (isIOS()) return sender ? `From ${sender}` : "";

  const ua = self.navigator?.userAgent ?? "";
  const macWebKit =
    /Macintosh|Mac OS X/.test(ua) &&
    !/Chrome|Chromium|Edg\/|OPR\/|Firefox/.test(ua);
  return macWebKit ? "" : "Nexora";
}

function notificationBody(data) {
  const sender = textOf(data.senderName);
  if (typeof data.message === "string") {
    const content = data.message.trim();
    if (isIOS()) return content;
    if (sender && content) return `${sender}\n${content}`;
    return sender || content;
  }

  const legacyBody = textOf(data.body);
  const legacyTitle = textOf(data.title);
  if (!legacyBody)
    return legacyTitle && legacyTitle !== "Nexora" ? legacyTitle : "";
  if (
    !legacyTitle ||
    legacyTitle === "Nexora" ||
    legacyBody.startsWith(`${legacyTitle}:`) ||
    legacyBody.startsWith(`${legacyTitle}\n`)
  ) {
    return legacyBody;
  }
  return `${legacyTitle}\n${legacyBody}`;
}

function notificationTimestamp(data) {
  const timestamp = Number(data.timestamp);
  return Number.isFinite(timestamp) && timestamp > 0 ? timestamp : Date.now();
}

// iOS shows the installed app icon on the left and ignores this image.
// Other systems use it as the notification image.
function notificationOptions(data, tag, timestamp) {
  const options = {
    body: notificationBody(data),
    icon: APP_ICON,
    badge: APP_BADGE,
    tag,
    renotify: true,
    timestamp,
    data: {
      url: textOf(data.url) || "/",
      conversationId: textOf(data.conversationId),
      call: data.call,
    },
  };

  if (data.kind === "call" && data.call) {
    options.actions = [
      { action: "accept", title: "Accept" },
      { action: "reject", title: "Reject" },
    ];
    options.requireInteraction = true;
  }

  return options;
}

function isApplePlatform() {
  return /iPhone|iPad|iPod|Macintosh|Mac OS X/.test(
    self.navigator?.userAgent ?? "",
  );
}

// Set the home-screen badge without awaiting it. On iOS the promise can hang
// for the rest of the push, which would block the notification.
function applyAppBadge(count) {
  if (!Number.isInteger(count) || count < 0) return;
  try {
    const badgeApi = self.navigator;
    if (!badgeApi) return;
    const pending =
      count > 0 ? badgeApi.setAppBadge?.(count) : badgeApi.clearAppBadge?.();
    if (pending && typeof pending.catch === "function") pending.catch(() => {});
  } catch {
    // The notification is already on screen.
  }
}

async function presentNotification(data) {
  const conversationId = textOf(data.conversationId);
  const groupTag = textOf(data.tag) || conversationId || "nexora";
  const timestamp = notificationTimestamp(data);
  const apple = isApplePlatform();
  // macOS updates a notification with the same tag in place and then skips the
  // banner. A new tag makes every message banner; the previous one for this
  // chat is closed afterward so Notification Center still keeps a single entry.
  // iOS does not replace by tag, so the same close keeps one notice per chat.
  const tag = apple
    ? `${groupTag}:${timestamp}:${Math.random().toString(36).slice(2, 8)}`
    : groupTag;

  await self.registration.showNotification(
    notificationTitle(data),
    notificationOptions(data, tag, timestamp),
  );

  applyAppBadge(data.badgeCount);

  if (apple && conversationId) {
    try {
      // Let macOS commit the new banner before the previous entry is removed.
      await new Promise((resolve) => setTimeout(resolve, 150));
      const open = await self.registration.getNotifications();
      for (const notification of open) {
        if (
          notification.tag !== tag &&
          notification.data?.conversationId === conversationId
        ) {
          notification.close();
        }
      }
    } catch {
      // The new banner is already shown.
    }
  }
}

self.addEventListener("push", (event) => {
  event.waitUntil(
    (async () => {
      const data = parsePushData(event);
      const windows = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      // someone is looking at the app: the in-app UI already shows the message
      if (windows.some((client) => client.visibilityState === "visible"))
        return;

      await enqueueShow(textOf(data.conversationId), () =>
        presentNotification(data),
      );
    })(),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const { url, conversationId } = event.notification.data ?? {};
  const callAction =
    event.action === "accept" || event.action === "reject"
      ? event.action
      : undefined;

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      const existing = windows[0];

      if (existing) {
        await existing.focus();
        existing.postMessage(
          callAction
            ? {
                type: "call-action",
                action: callAction,
                call: event.notification.data?.call,
              }
            : { type: "open-conversation", conversationId },
        );
        return;
      }
      const opened = await self.clients.openWindow(url ?? "/");
      if (opened && callAction) {
        opened.postMessage({
          type: "call-action",
          action: callAction,
          call: event.notification.data?.call,
        });
      }
    })(),
  );
});
