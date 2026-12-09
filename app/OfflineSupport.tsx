"use client";

import { useEffect } from "react";

export default function OfflineSupport() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    const isLocalDevelopment =
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1" ||
      window.location.hostname.endsWith(".localhost");

    if (isLocalDevelopment) {
      // A cache-first service worker can serve stale Next.js chunks during local development.
      void (async () => {
        const registrations = await navigator.serviceWorker.getRegistrations();
        await Promise.all(registrations.map((registration) => registration.unregister()));

        if ("caches" in window) {
          const keys = await caches.keys();
          await Promise.all(
            keys
              .filter((key) => key.startsWith("streamivio-"))
              .map((key) => caches.delete(key)),
          );
        }
      })();
      return;
    }

    navigator.serviceWorker.register("/sw.js").catch((error) => {
      console.error("Streamivio offline setup failed:", error);
    });
  }, []);

  return null;
}
