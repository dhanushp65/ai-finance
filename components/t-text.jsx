"use client";

import { useLanguage } from "@/context/language-context";

export function TText({ k, fallback }) {
  const { t, language, mounted } = useLanguage();

  if (!mounted) return null;

  if (language === "en") {
    return t(k) || fallback || k;
  }

  return t(k) || "";
}
