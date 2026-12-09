"use client";

import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import Script from "next/script";
import type { BeforeSendEvent } from "@vercel/analytics/next";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { usePathname } from "next/navigation";
import {
  GA_MEASUREMENT_ID,
  initializeGoogleAnalytics,
  setAnalyticsConsent,
  trackAnalyticsEvent,
} from "@/lib/analytics";
import { AnalyticsConsentContext } from "@/components/analytics/analytics-context";
import { ScrollDepthTracker } from "@/components/analytics/tracking";

const CONSENT_STORAGE_KEY = "cake-studio-analytics-consent";
const SETTINGS_EVENT = "cake-studio:open-analytics-settings";

function excludeAdminAnalytics(event: BeforeSendEvent) {
  const pathname = new URL(event.url, window.location.origin).pathname;
  return pathname === "/admin" || pathname.startsWith("/admin/") ? null : event;
}

function readConsentPreference(): boolean | null {
  if (typeof window === "undefined") return null;
  try {
    const saved = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    return saved === "granted" ? true : saved === "denied" ? false : null;
  } catch {
    return null;
  }
}

function subscribeToHydration() {
  return () => {};
}

export function OpenAnalyticsSettings() {
  return (
    <button
      type="button"
      className="analytics-settings-button"
      onClick={() => window.dispatchEvent(new Event(SETTINGS_EVENT))}
    >
      Privacy settings
    </button>
  );
}

export function AnalyticsProvider({ children }: { children: React.ReactNode }) {
  const [consent, setConsent] = useState<boolean | null>(readConsentPreference);
  const ready = useSyncExternalStore(
    subscribeToHydration,
    () => true,
    () => false,
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const pathname = usePathname();
  const lastPageView = useRef<string | null>(null);

  useEffect(() => {
    const openSettings = () => setSettingsOpen(true);
    window.addEventListener(SETTINGS_EVENT, openSettings);
    return () => window.removeEventListener(SETTINGS_EVENT, openSettings);
  }, []);

  useEffect(() => {
    if (!ready) return;
    setAnalyticsConsent(consent === true && Boolean(GA_MEASUREMENT_ID));
    if (consent) initializeGoogleAnalytics();
  }, [consent, ready]);

  useEffect(() => {
    if (!ready || consent !== true) {
      lastPageView.current = null;
      return;
    }
    if (!pathname) return;
    if (pathname === "/admin" || pathname.startsWith("/admin/")) {
      lastPageView.current = pathname;
      return;
    }
    if (lastPageView.current === pathname) return;

    lastPageView.current = pathname;
    initializeGoogleAnalytics();
    trackAnalyticsEvent({
      name: "page_view",
      params: {
        page_path: pathname,
        page_title: document.title,
        page_location: `${window.location.origin}${pathname}`,
      },
    });
  }, [consent, pathname, ready]);

  const saveConsent = useCallback((granted: boolean) => {
    try {
      window.localStorage.setItem(
        CONSENT_STORAGE_KEY,
        granted ? "granted" : "denied",
      );
    } catch {
      // The visitor's choice still applies for this page session.
    }
    setAnalyticsConsent(granted && Boolean(GA_MEASUREMENT_ID));
    setConsent(granted);
    setSettingsOpen(false);
  }, []);

  return (
    <AnalyticsConsentContext.Provider value={consent === true}>
      {children}
      {ready && consent === true && (
        <>
          {GA_MEASUREMENT_ID && (
            <Script
              id="google-analytics"
              src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
              strategy="afterInteractive"
              onError={() =>
                console.error("Google Analytics script failed to load")
              }
            />
          )}
          <Analytics beforeSend={excludeAdminAnalytics} />
          <SpeedInsights />
          <ScrollDepthTracker pathname={pathname ?? "/"} />
        </>
      )}
      {ready && (consent === null || settingsOpen) && (
        <aside
          className="analytics-consent"
          role="dialog"
          aria-label="Analytics privacy settings"
          aria-live="polite"
        >
          <div>
            <strong>Help us improve the website?</strong>
            <p>
              Optional analytics and performance measurements help us improve
              the cake-ordering experience. No order or contact details are
              sent.
            </p>
          </div>
          <div className="analytics-consent-actions">
            <button type="button" onClick={() => saveConsent(false)}>
              Decline
            </button>
            <button
              type="button"
              className="accept"
              onClick={() => saveConsent(true)}
            >
              Allow analytics
            </button>
          </div>
        </aside>
      )}
    </AnalyticsConsentContext.Provider>
  );
}
