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
    <div
      aria-label="Local time"
      className="pointer-events-none fixed left-[112px] top-[124px] z-[60] w-fit rounded-full border border-white/10 bg-black/65 px-3 py-1.5 shadow-[0_12px_30px_rgba(0,0,0,0.35)] backdrop-blur-sm max-[1023px]:left-3 max-[1023px]:top-[112px] max-[1023px]:z-[60]"
    >
      <span className="font-mono text-[10px] font-semibold tracking-[0.12em] text-sky-200 sm:text-xs">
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
