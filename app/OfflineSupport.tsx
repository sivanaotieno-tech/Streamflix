"use client";

import { useEffect } from "react";

export default function OfflineSupport() {
  useEffect(() => {
    // Offline caching would keep serving old files while developing, so remove it locally.
    if (["localhost", "127.0.0.1"].includes(window.location.hostname)) {
      navigator.serviceWorker?.getRegistrations().then((all) => all.forEach((registration) => registration.unregister()));
      window.caches?.keys().then((keys) => keys.filter((key) => key.startsWith("streamivio-")).forEach((key) => window.caches.delete(key)));
      return;
    }
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch((error) => {
        console.error("Streamivio offline setup failed:", error);
      });
    }
  }, []);
  return null;
}
