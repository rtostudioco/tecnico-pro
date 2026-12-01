"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

export type AppLocale = "es" | "en";

type LocaleContextValue = {
  locale: AppLocale;
  setLocale: (locale: AppLocale) => void;
};

const LocaleContext = createContext<LocaleContextValue | null>(null);
const STORAGE_KEY = "tecnico-pro-locale";
const COOKIE_KEY = "tecnico_pro_locale";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 400;

function readCookieLocale(): AppLocale | null {
  try {
    const entry = document.cookie.split("; ").find((item) => item.startsWith(COOKIE_KEY + "="));
    const value = entry?.slice(COOKIE_KEY.length + 1);
    return value === "es" || value === "en" ? value : null;
  } catch {
    return null;
  }
}

function readStoredLocale(): AppLocale | null {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved === "es" || saved === "en" ? saved : null;
  } catch {
    return null;
  }
}

function persistLocale(locale: AppLocale) {
  // Cookies are scoped to the host, not the TCP port. This keeps the choice
  // across Electron launches even when its loopback server reserves a new port.
  try {
    document.cookie = COOKIE_KEY + "=" + locale + "; Path=/; Max-Age=" + COOKIE_MAX_AGE + "; SameSite=Lax";
  } catch {
    // Local storage remains a fallback for restricted cookie environments.
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    // Locale selection still works for the current session.
  }
}

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  // English is the distribution default; an existing user's saved choice wins.
  const [locale, setLocaleState] = useState<AppLocale>("en");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const saved = readCookieLocale() ?? readStoredLocale();
    if (saved) {
      setLocaleState(saved);
      // Migrate a prior localStorage preference to the port-independent cookie.
      persistLocale(saved);
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    document.documentElement.lang = locale === "es" ? "es" : "en-US";
    persistLocale(locale);
  }, [locale, hydrated]);

  const value = useMemo(() => ({
    locale,
    setLocale: (next: AppLocale) => setLocaleState(next),
  }), [locale]);

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  const context = useContext(LocaleContext);
  if (!context) throw new Error("useLocale must be used inside LocaleProvider");
  return context;
}
