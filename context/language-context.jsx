"use client";

import React, { createContext, useContext, useState, useEffect, useMemo } from "react";
import { translations } from "@/lib/translations";

const LanguageContext = createContext();

export const LANGUAGES = {
  en: { name: "English", native: "English", flag: "🇬🇧" },
  hi: { name: "Hindi", native: "हिन्दी", flag: "🇮🇳" },
  ta: { name: "Tamil", native: "தமிழ்", flag: "🇮🇳" },
  te: { name: "Telugu", native: "తెలుగు", flag: "🇮🇳" },
  bn: { name: "Bengali", native: "বাংলা", flag: "🇮🇳" },
  mr: { name: "Marathi", native: "मराठी", flag: "🇮🇳" },
  gu: { name: "Gujarati", native: "ગુજરાતી", flag: "🇮🇳" },
  kn: { name: "Kannada", native: "ಕನ್ನಡ", flag: "🇮🇳" },
  ml: { name: "Malayalam", native: "മലയാളം", flag: "🇮🇳" },
  pa: { name: "Punjabi", native: "ਪੰਜਾਬੀ", flag: "🇮🇳" },
  ur: { name: "Urdu", native: "اردو", flag: "🇮🇳" },
  or: { name: "Odia", native: "ଓଡ଼ିଆ", flag: "🇮🇳" },
  as: { name: "Assamese", native: "অসমীয়া", flag: "🇮🇳" },
};

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => {
    if (typeof window === "undefined") return "en";
    const saved = window.localStorage.getItem("welth-language");
    return saved && LANGUAGES[saved] ? saved : "en";
  });
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = language;
      document.documentElement.setAttribute("data-lang", language);
    }
  }, [language]);

  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key === "welth-language" && event.newValue && LANGUAGES[event.newValue]) {
        setLanguageState(event.newValue);
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const setLanguage = (lang) => {
    if (!LANGUAGES[lang]) return;
    setLanguageState(lang);
    if (typeof window !== "undefined") {
      window.localStorage.setItem("welth-language", lang);
      document.cookie = `welth-language=${lang}; path=/; max-age=31536000; samesite=lax`;
    }
  };

  const t = (key) => {
    if (language === "en") {
      return translations.en?.[key] || key;
    }

    // In non-English languages, do not fall back to English.
    // Show only the selected language content.
    return translations[language]?.[key] || "";
  };

  const value = useMemo(
    () => ({ language, setLanguage, LANGUAGES, t, mounted }),
    [language, mounted]
  );

  if (!mounted) return null;

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}
