import type { Cake } from "@/lib/products";

export type AnalyticsItem = {
  item_id: string;
  item_name: string;
  item_variant: string;
  price: number;
  quantity: number;
  index?: number;
};

type ValueEvent = {
  currency: "USD";
  value: number;
  items: AnalyticsItem[];
};

export type AnalyticsEvent =
  | {
      name: "page_view";
      params: {
        page_path: string;
        page_title: string;
        page_location: string;
      };
    }
  | {
      name: "view_item_list";
      params: { item_list_name: string; items: AnalyticsItem[] };
    }
  | {
      name: "select_item";
      params: { item_list_name: string; items: [AnalyticsItem] };
    }
  | { name: "view_item"; params: ValueEvent }
  | { name: "add_to_cart"; params: ValueEvent }
  | { name: "remove_from_cart"; params: ValueEvent }
  | { name: "view_cart"; params: ValueEvent }
  | { name: "begin_checkout"; params: ValueEvent }
  | { name: "generate_lead"; params: ValueEvent }
  | {
      name: "select_content";
      params: {
        content_type: "cta";
        element_name: string;
        element_location: string;
        page_path: string;
      };
    }
  | {
      name: "whatsapp_click";
      params: {
        element_name: string;
        element_location: string;
        page_path: string;
      };
    }
  | {
      name: "scroll_depth";
      params: {
        page_path: string;
        scroll_percentage: 25 | 50 | 75 | 90;
        page_type: string;
      };
    };

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const configuredMeasurementId = process.env.NEXT_PUBLIC_GA_ID?.trim() ?? "";
export const GA_MEASUREMENT_ID = /^G-[A-Z0-9]{10}$/i.test(
  configuredMeasurementId,
)
  ? configuredMeasurementId
  : "";

let analyticsConsent = false;
let initializedMeasurementId = "";

function prepareGoogleAnalyticsQueue() {
  if (typeof window === "undefined") return;
  window.dataLayer ??= [];
  window.gtag ??= (...args: unknown[]) => {
    window.dataLayer?.push(args);
  };
}

prepareGoogleAnalyticsQueue();

export function toAnalyticsItem(
  cake: Cake,
  quantity = 1,
  index?: number,
): AnalyticsItem {
  return {
    item_id: cake.id,
    item_name: cake.name,
    item_variant: cake.flavour,
    price: cake.price,
    quantity,
    ...(index === undefined ? {} : { index }),
  };
}

export function setAnalyticsConsent(granted: boolean) {
  analyticsConsent = granted;
  if (typeof window === "undefined" || !window.gtag) return;

  try {
    window.gtag("consent", "update", {
      analytics_storage: granted ? "granted" : "denied",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    });
  } catch (error) {
    console.error("Google Analytics consent update failed", error);
  }
}

export function initializeGoogleAnalytics() {
  if (typeof window === "undefined" || !analyticsConsent || !GA_MEASUREMENT_ID)
    return;

  try {
    prepareGoogleAnalyticsQueue();
    const gtag = window.gtag;
    if (!gtag) return;

    if (initializedMeasurementId === GA_MEASUREMENT_ID) return;

    gtag("js", new Date());
    gtag("consent", "default", {
      analytics_storage: "granted",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    });
    gtag("config", GA_MEASUREMENT_ID, {
      send_page_view: false,
      debug_mode: process.env.NODE_ENV !== "production",
    });
    initializedMeasurementId = GA_MEASUREMENT_ID;
  } catch (error) {
    console.error("Google Analytics initialization failed", error);
  }
}

export function trackAnalyticsEvent(event: AnalyticsEvent) {
  if (typeof window === "undefined" || !analyticsConsent || !window.gtag)
    return;

  try {
    window.gtag("event", event.name, event.params);
  } catch (error) {
    console.error("Analytics event dispatch failed", event.name, error);
  }
}

export function currentPagePath() {
  return typeof window === "undefined" ? "/" : window.location.pathname;
}

export function trackContentClick(
  elementName: string,
  elementLocation: string,
) {
  trackAnalyticsEvent({
    name: "select_content",
    params: {
      content_type: "cta",
      element_name: elementName,
      element_location: elementLocation,
      page_path: currentPagePath(),
    },
  });
}

export function trackWhatsAppClick(
  elementName: string,
  elementLocation: string,
) {
  trackAnalyticsEvent({
    name: "whatsapp_click",
    params: {
      element_name: elementName,
      element_location: elementLocation,
      page_path: currentPagePath(),
    },
  });
}
