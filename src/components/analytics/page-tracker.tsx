"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";

/** Sends one anonymous page view per page the visitor opens (counts for Admin → Visitors). */
export function PageTracker() {
  const pathname = usePathname();
  const search = useSearchParams();
  const last = useRef<string | null>(null);

  useEffect(() => {
    const path = pathname + (search.size ? `?${search.toString()}` : "");
    if (last.current === path) return;
    last.current = path;
    const body = JSON.stringify({ path, referrer: document.referrer || null });
    try {
      if (!navigator.sendBeacon?.("/api/track", new Blob([body], { type: "application/json" }))) {
        fetch("/api/track", { method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true }).catch(() => {});
      }
    } catch { /* never break the page for analytics */ }
  }, [pathname, search]);

  return null;
}
