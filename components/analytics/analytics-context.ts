"use client";

import { createContext, useContext } from "react";

export const AnalyticsConsentContext = createContext(false);

export function useAnalyticsConsent() {
  return useContext(AnalyticsConsentContext);
}
