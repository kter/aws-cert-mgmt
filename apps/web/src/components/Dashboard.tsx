"use client";

import type { CertificationsResponse } from "@aws-cert-mgmt/shared";
import { useCallback, useEffect, useState } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { ApiError, fetchCertifications } from "@/lib/api";
import { pathForUsername, USERNAME_STORAGE_KEY, usernameFromPath } from "@/lib/path";
import { CertCard } from "./CertCard";
import { LanguageToggle } from "./LanguageToggle";
import { SummaryBar } from "./SummaryBar";
import { UsernameForm } from "./UsernameForm";

type Mode = "form" | "loading" | "loaded" | "error";
type ErrorKind = "notFound" | "invalid" | "fetch";

export function Dashboard() {
  const { t } = useLanguage();
  const [mode, setMode] = useState<Mode>("form");
  const [username, setUsername] = useState("");
  const [data, setData] = useState<CertificationsResponse | null>(null);
  const [errorKind, setErrorKind] = useState<ErrorKind>("fetch");

  const load = useCallback(async (name: string) => {
    setUsername(name);
    setMode("loading");
    window.localStorage.setItem(USERNAME_STORAGE_KEY, name);
    try {
      const res = await fetchCertifications(name);
      setData(res);
      setMode("loaded");
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) setErrorKind("notFound");
      else if (err instanceof ApiError && err.status === 400) setErrorKind("invalid");
      else setErrorKind("fetch");
      setMode("error");
    }
  }, []);

  // Resolve the active username from the URL path, then localStorage.
  const resolve = useCallback(() => {
    const fromPath = usernameFromPath(window.location.pathname);
    if (fromPath) {
      void load(fromPath);
      return;
    }
    const stored = window.localStorage.getItem(USERNAME_STORAGE_KEY);
    if (stored) {
      window.history.replaceState(null, "", pathForUsername(stored));
      void load(stored);
      return;
    }
    setMode("form");
  }, [load]);

  useEffect(() => {
    resolve();
    window.addEventListener("popstate", resolve);
    return () => window.removeEventListener("popstate", resolve);
  }, [resolve]);

  const handleSubmit = useCallback(
    (name: string) => {
      window.history.pushState(null, "", pathForUsername(name));
      void load(name);
    },
    [load],
  );

  const handleChangeUser = useCallback(() => {
    window.history.pushState(null, "", "/");
    setMode("form");
  }, []);

  const handleRefresh = useCallback(() => {
    if (username) void load(username);
  }, [username, load]);

  return (
    <div className="dashboard">
      <header className="app-header">
        <h1 className="app-title">{t.appTitle}</h1>
        <LanguageToggle />
      </header>

      {mode === "form" ? <UsernameForm onSubmit={handleSubmit} /> : null}

      {mode === "loading" ? (
        <p className="loading" data-testid="loading">
          {t.loading}
        </p>
      ) : null}

      {mode === "error" ? (
        <div className="error-panel" data-testid="error-panel" role="alert">
          <p>
            {errorKind === "notFound"
              ? t.errorNotFound(username)
              : errorKind === "invalid"
                ? t.errorInvalid
                : t.errorFetch}
          </p>
          <button type="button" onClick={handleChangeUser}>
            {t.changeUser}
          </button>
        </div>
      ) : null}

      {mode === "loaded" && data ? (
        <div className="results">
          <div className="results-toolbar">
            <div className="results-user">
              <span className="user-handle" data-testid="active-username">
                @{data.username}
              </span>
              <span className="fetched-at">{t.lastFetched(formatFetched(data.fetchedAt))}</span>
            </div>
            <div className="results-actions">
              <button type="button" onClick={handleRefresh} data-testid="refresh">
                {t.refresh}
              </button>
              <button type="button" onClick={handleChangeUser} data-testid="change-user">
                {t.changeUser}
              </button>
            </div>
          </div>

          <SummaryBar summary={data.summary} />

          {data.certifications.length === 0 ? (
            <div className="empty-panel" data-testid="empty-panel">
              <h2>{t.emptyTitle}</h2>
              <p>{t.emptyBody}</p>
            </div>
          ) : (
            <div className="cert-grid" data-testid="cert-grid">
              {data.certifications.map((cert) => (
                <CertCard key={cert.badgeId} cert={cert} />
              ))}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}

function formatFetched(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tokyo",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(d);
}
