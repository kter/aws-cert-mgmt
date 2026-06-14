"use client";

import { normalizeUsername } from "@aws-cert-mgmt/shared";
import { useState } from "react";
import { useLanguage } from "@/contexts/LanguageContext";

export function UsernameForm({ onSubmit }: { onSubmit: (username: string) => void }) {
  const { t } = useLanguage();
  const [value, setValue] = useState("");
  const [error, setError] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const normalized = normalizeUsername(value);
    if (!normalized) {
      setError(true);
      return;
    }
    setError(false);
    onSubmit(normalized);
  }

  return (
    <section className="username-card">
      <h2>{t.enterUsernameTitle}</h2>
      <p className="tagline">{t.tagline}</p>
      <form onSubmit={handleSubmit} className="username-form">
        <label htmlFor="credly-username">{t.usernameLabel}</label>
        <div className="username-row">
          <input
            id="credly-username"
            name="username"
            type="text"
            autoComplete="off"
            placeholder={t.usernamePlaceholder}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            data-testid="username-input"
          />
          <button type="submit" data-testid="username-submit">
            {t.viewButton}
          </button>
        </div>
        {error ? (
          <p className="error-text" role="alert">
            {t.errorInvalid}
          </p>
        ) : null}
      </form>
    </section>
  );
}
