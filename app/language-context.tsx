"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type Language = "ky" | "ru";

interface LanguageContextType {
  lang: Language;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
}

const LanguageContext = createContext<LanguageContextType>({
  lang: "ky",
  setLang: () => {},
  toggleLang: () => {},
});

function persistLanguage(next: Language) {
  try {
    window.localStorage.setItem("bilim_lang", next);
  } catch {
    // ignore storage errors
  }
  try {
    document.cookie = `bilim_lang=${next}; path=/; max-age=31536000; SameSite=Lax`;
  } catch {
    // ignore cookie errors
  }
  try {
    document.documentElement.lang = next;
  } catch {
    // ignore dom errors
  }
  try {
    window.dispatchEvent(new CustomEvent("bilim-lang-change", { detail: next }));
  } catch {
    // ignore event errors
  }
}

function readPersistedLanguage(): Language | null {
  try {
    const saved = window.localStorage.getItem("bilim_lang");
    if (saved === "ky" || saved === "ru") {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  try {
    const match = document.cookie.match(/(?:^|;\s*)bilim_lang=(ky|ru)(?:;|$)/);
    if (match && (match[1] === "ky" || match[1] === "ru")) {
      return match[1];
    }
  } catch {
    // ignore cookie errors
  }
  return null;
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>("ky");

  useEffect(() => {
    const saved = readPersistedLanguage();
    if (saved) {
      setLangState(saved);
      try {
        document.documentElement.lang = saved;
      } catch {
        // ignore dom errors
      }
    }
  }, []);

  const setLang = (next: Language) => {
    setLangState(next);
    persistLanguage(next);
  };

  const toggleLang = () => {
    setLangState((prev) => {
      const next: Language = prev === "ky" ? "ru" : "ky";
      persistLanguage(next);
      return next;
    });
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
