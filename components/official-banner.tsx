"use client";

import { useEffect, useState } from "react";

type OfficialBannerProps = {
  title: string;
  year?: string;
  type: string;
  imdbId?: string;
  id?: string;
  fallback?: string | null;
  className?: string;
};

export function OfficialBanner({
  title,
  year = "",
  type,
  imdbId = "",
  id = "",
  fallback = null,
  className = "",
}: OfficialBannerProps) {
  const [backdrop, setBackdrop] = useState<string | null>(fallback);
  const [logo, setLogo] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ id, title, year, type, imdb_id: imdbId });
    fetch("/api/title?" + params.toString(), { cache: "force-cache", signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) return;
        const payload = await response.json();
        const detail = payload?.title;
        if (!detail) return;
        setBackdrop(typeof detail.backdrop === "string" ? detail.backdrop : typeof detail.background === "string" ? detail.background : fallback);
        setLogo(typeof detail.logo === "string" ? detail.logo : null);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [fallback, id, imdbId, title, type, year]);

  return (
    <div className={"official-banner relative overflow-hidden " + className} role="img" aria-label={title + " official banner"}>
      {backdrop
        ? <img src={backdrop} alt="" className="h-full w-full object-cover" />
        : <div className="official-banner-fallback absolute inset-0">
            {logo ? <img src={logo} alt="" className="official-banner-logo" /> : <span className="official-banner-brand">STREAMIVIO</span>}
            <span className="official-banner-title">{title}</span>
          </div>}
    </div>
  );
}
