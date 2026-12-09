"use client";

import { useEffect, useRef } from "react";
import { trackAnalyticsEvent, toAnalyticsItem } from "@/lib/analytics";
import type { Cake } from "@/lib/products";
import { useAnalyticsConsent } from "@/components/analytics/analytics-context";

export function CakeListTracker({ cakes }: { cakes: Cake[] }) {
  const consent = useAnalyticsConsent();
  const tracked = useRef(false);

  useEffect(() => {
    if (!consent || tracked.current) return;
    tracked.current = true;
    trackAnalyticsEvent({
      name: "view_item_list",
      params: {
        item_list_name: "cake_menu",
        items: cakes.map((cake, index) => toAnalyticsItem(cake, 1, index + 1)),
      },
    });
  }, [cakes, consent]);

  return null;
}

export function ScrollDepthTracker({ pathname }: { pathname: string }) {
  const consent = useAnalyticsConsent();

  useEffect(() => {
    if (!consent || pathname === "/admin" || pathname.startsWith("/admin/"))
      return;

    const thresholds = [25, 50, 75, 90] as const;
    const reached = new Set<number>();
    let frame = 0;
    const pageType = getPageType(pathname);

    function checkDepth() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const documentHeight = document.documentElement.scrollHeight;
        const scrollableHeight = documentHeight - window.innerHeight;
        if (scrollableHeight <= 0) return;

        const percentage = Math.min(
          100,
          Math.floor((window.scrollY / scrollableHeight) * 100),
        );
        for (const threshold of thresholds) {
          if (percentage < threshold || reached.has(threshold)) continue;
          reached.add(threshold);
          trackAnalyticsEvent({
            name: "scroll_depth",
            params: {
              page_path: pathname,
              scroll_percentage: threshold,
              page_type: pageType,
            },
          });
        }
      });
    }

    window.addEventListener("scroll", checkDepth, { passive: true });
    window.addEventListener("resize", checkDepth, { passive: true });
    const observer = new ResizeObserver(checkDepth);
    observer.observe(document.documentElement);
    if (document.body) observer.observe(document.body);
    checkDepth();

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", checkDepth);
      window.removeEventListener("resize", checkDepth);
      observer.disconnect();
    };
  }, [consent, pathname]);

  return null;
}

function getPageType(pathname: string) {
  if (pathname === "/") return "home";
  if (pathname === "/menu") return "menu";
  if (pathname.startsWith("/menu/")) return "cake_detail";
  if (pathname === "/order") return "order";
  return "other";
}
