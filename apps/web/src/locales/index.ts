import type { CertStatus } from "@aws-cert-mgmt/shared";

export type Lang = "ja" | "en";

export interface Dict {
  appTitle: string;
  tagline: string;
  enterUsernameTitle: string;
  usernameLabel: string;
  usernamePlaceholder: string;
  viewButton: string;
  refresh: string;
  changeUser: string;
  lastFetched: (when: string) => string;
  loading: string;
  summaryTotal: string;
  statusLabel: Record<CertStatus, string>;
  issued: string;
  expires: string;
  daysLeft: (n: number) => string;
  expiredAgo: (n: number) => string;
  expiresToday: string;
  noExpiryNote: string;
  viewOnCredly: string;
  errorNotFound: (username: string) => string;
  errorFetch: string;
  errorInvalid: string;
  emptyTitle: string;
  emptyBody: string;
  langName: string;
}

export const dictionaries: Record<Lang, Dict> = {
  ja: {
    appTitle: "AWS 資格 有効期限管理",
    tagline: "Credly のユーザー名から、AWS 認定の有効期限をまとめて確認できます。",
    enterUsernameTitle: "Credly ユーザー名を入力",
    usernameLabel: "Credly ユーザー名",
    usernamePlaceholder: "例: tomohiko-takahashi",
    viewButton: "表示する",
    refresh: "今すぐ更新",
    changeUser: "ユーザー名を変更",
    lastFetched: (when) => `取得時刻: ${when}`,
    loading: "読み込み中…",
    summaryTotal: "合計",
    statusLabel: {
      VALID: "有効",
      EXPIRING_SOON: "期限間近",
      EXPIRED: "失効",
      NO_EXPIRY: "無期限",
    },
    issued: "取得日",
    expires: "有効期限",
    daysLeft: (n) => `残り ${n} 日`,
    expiredAgo: (n) => `${n} 日前に失効`,
    expiresToday: "本日失効",
    noExpiryNote: "有効期限なし",
    viewOnCredly: "Credly で見る",
    errorNotFound: (username) => `Credly プロフィール「${username}」が見つかりません。`,
    errorFetch: "Credly からの取得に失敗しました。時間をおいて再度お試しください。",
    errorInvalid: "ユーザー名の形式が正しくありません。",
    emptyTitle: "AWS 認定が見つかりません",
    emptyBody: "このユーザーの公開バッジに AWS 認定が含まれていないようです。",
    langName: "日本語",
  },
  en: {
    appTitle: "AWS Certification Expiry",
    tagline: "Enter your Credly username to see all your AWS certification expiry dates.",
    enterUsernameTitle: "Enter your Credly username",
    usernameLabel: "Credly username",
    usernamePlaceholder: "e.g. tomohiko-takahashi",
    viewButton: "View",
    refresh: "Refresh now",
    changeUser: "Change username",
    lastFetched: (when) => `Fetched at: ${when}`,
    loading: "Loading…",
    summaryTotal: "Total",
    statusLabel: {
      VALID: "Valid",
      EXPIRING_SOON: "Expiring soon",
      EXPIRED: "Expired",
      NO_EXPIRY: "No expiry",
    },
    issued: "Issued",
    expires: "Expires",
    daysLeft: (n) => `${n} days left`,
    expiredAgo: (n) => `Expired ${n} days ago`,
    expiresToday: "Expires today",
    noExpiryNote: "No expiry",
    viewOnCredly: "View on Credly",
    errorNotFound: (username) => `Credly profile "${username}" was not found.`,
    errorFetch: "Failed to fetch from Credly. Please try again in a moment.",
    errorInvalid: "That username is not in a valid format.",
    emptyTitle: "No AWS certifications found",
    emptyBody: "This user's public badges don't appear to include any AWS certifications.",
    langName: "English",
  },
};

export const DEFAULT_LANG: Lang = "ja";
export const LANG_STORAGE_KEY = "aws-cert-mgmt:lang";
