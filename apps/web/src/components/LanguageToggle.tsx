"use client";

import { useLanguage } from "@/contexts/LanguageContext";

export function LanguageToggle() {
  const { lang, toggle } = useLanguage();
  return (
    <button className="lang-toggle" onClick={toggle} data-testid="lang-toggle" type="button">
      {lang === "ja" ? "EN" : "日本語"}
    </button>
  );
}
