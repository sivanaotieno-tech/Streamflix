"use client";

import { useEffect, useState } from "react";

export function LiveClock() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div aria-label="Local time" className="pointer-events-none fixed bottom-3 right-3 z-[30] hidden lg:block rounded-full border border-white/10 bg-black/55 px-3 py-1.5 shadow-[0_12px_30px_rgba(0,0,0,0.35)] backdrop-blur-sm">
      <span className="font-mono text-[10px] font-semibold tracking-[0.18em] text-sky-200 sm:text-xs">
        {now ? new Intl.DateTimeFormat(undefined, {
          hour: "numeric",
          minute: "2-digit",
          second: "2-digit",
          hour12: true,
        }).format(now) : "--:--:--"}
      </span>
    </div>
  );
}
