"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

export type AppLocale = "es" | "en";

type LocaleContextValue = {
  locale: AppLocale;
  setLocale: (locale: AppLocale) => void;
};

const LocaleContext = createContext<LocaleContextValue | null>(null);
const STORAGE_KEY = "tecnico-pro-locale";

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  // English is the distribution default; an existing user's saved choice wins.
  const [locale, setLocaleState] = useState<AppLocale>("en");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "es" || saved === "en") setLocaleState(saved);
    } catch {
      // The application remains usable if browser storage is unavailable.
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    document.documentElement.lang = locale === "es" ? "es" : "en-US";
    try {
      window.localStorage.setItem(STORAGE_KEY, locale);
    } catch {
      // Locale selection still works for the current session.
    }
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
