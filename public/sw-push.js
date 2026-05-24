/**
 * sw-push.js — Push notification handler for Service Worker
 *
 * This file is loaded by the Vite PWA plugin's service worker.
 * It handles incoming push events and shows notifications.
 */

self.addEventListener("push", (event) => {
  if (!event.data) return;

  let data;
  try {
    data = event.data.json();
  } catch {
    data = { title: "Familienplaner", body: event.data.text() };
  }

  const options = {
    body: data.body || "",
    icon: "./pwa-192x192.png",
    badge: "./pwa-192x192.png",
    tag: data.tag || "familienplaner",
    renotify: true,
    vibrate: [200, 100, 200],
    data: {
      url: data.url || "./",
      tab: data.tab || "dashboard",
    },
    actions: data.actions || [],
  };

  event.waitUntil(
    self.registration.showNotification(data.title || "Familienplaner", options)
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const url = event.notification.data?.url || "./";

  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      // Focus existing window if open
      for (const client of clientList) {
        if (client.url.includes(self.location.origin) && "focus" in client) {
          return client.focus();
        }
      }
      // Open new window
      if (clients.openWindow) return clients.openWindow(url);
    })
  );
});