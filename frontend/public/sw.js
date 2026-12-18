// Nexora service worker: shows push notifications and opens the right chat when one is clicked.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim()),
);

self.addEventListener("push", (event) => {
  const data = event.data ? event.data.json() : {};

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      // someone is looking at the app: the in-app UI already shows the message
      if (windows.some((client) => client.visibilityState === "visible"))
        return;

      await self.registration.showNotification(data.title ?? "Nexora", {
        body: data.body ?? "",
        icon: "/icons/icon-192.png",
        badge: "/icons/badge-72.png",
        tag: data.tag,
        renotify: Boolean(data.tag),
        data: { url: data.url ?? "/", conversationId: data.conversationId },
      });
    })(),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const { url, conversationId } = event.notification.data ?? {};

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      const existing = windows[0];

      if (existing) {
        await existing.focus();
        existing.postMessage({ type: "open-conversation", conversationId });
        return;
      }
      await self.clients.openWindow(url ?? "/");
    })(),
  );
});
