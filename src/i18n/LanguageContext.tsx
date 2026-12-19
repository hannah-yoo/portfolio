import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

/**
 * The portfolio's five language modes:
 * - `default`: the bilingual Korean + English layout the site has always shown.
 * - `cn`: Simplified Chinese (Google Sheet `cn` columns).
 * - `hk`: Hong Kong Traditional Chinese / Cantonese flavour (the `hk` columns).
 * - `tw`: Taiwan Traditional Chinese (the `tw` columns).
 * - `jp`: Japanese (the `jp` columns).
 */
export type LanguageMode = "default" | "cn" | "hk" | "tw" | "jp";

export const LANGUAGE_STORAGE_KEY = "portfolio-lang";

export const LANGUAGE_OPTIONS: LanguageMode[] = ["default", "cn", "hk", "tw", "jp"];

export const LANGUAGE_LABELS: Record<LanguageMode, string> = {
  default: "KR·EN",
  cn: "简中",
  hk: "HK(粵)",
  tw: "TW(繁)",
  jp: "日本語",
};

export const HTML_LANG: Record<LanguageMode, string> = {
  default: "ko",
  cn: "zh-CN",
  hk: "zh-HK",
  tw: "zh-TW",
  jp: "ja",
};

/** `zh-HK`, `zh-MO`, `zh-Hant-HK` … and `yue…` are Hong Kong / Cantonese. */
const isHongKongLocale = (value: string) =>
  value.startsWith("yue") || (value.startsWith("zh") && (value.includes("hk") || value.includes("mo")));

/** `zh-TW`, `zh-Hant`, `zh-Hant-TW` … (anything Traditional Chinese that is not HK/MO). */
const isTaiwanLocale = (value: string) =>
  value.startsWith("zh") && !isHongKongLocale(value) && (value.includes("tw") || value.includes("hant"));

/**
 * Maps URL values, stored values and browser locales to a mode.
 * Legacy values still work: `zh` → `cn`, `tc` → `hk` (old shorthand), `ja` → `jp`,
 * `zh-HK` / `zh-MO` / `yue` → `hk`, `zh-TW` / `zh-Hant` → `tw`.
 */
const asLanguageMode = (value: string | null | undefined): LanguageMode | null => {
  if (!value) return null;
  const normalized = value.trim().toLowerCase().replace(/_/g, "-");
  if (!normalized) return null;
  if (normalized === "default" || normalized === "ko" || normalized === "en") return "default";
  if (normalized === "cn" || normalized === "jp" || normalized === "hk" || normalized === "tw") {
    return normalized;
  }
  if (normalized === "tc") return "hk";
  if (isHongKongLocale(normalized)) return "hk";
  if (isTaiwanLocale(normalized)) return "tw";
  if (normalized.startsWith("zh")) return "cn";
  if (normalized.startsWith("ja")) return "jp";
  return null;
};

/** `?lang=cn|hk|tw|jp|default` wins over everything stored or detected. */
const readQueryLanguage = (): LanguageMode | null => {
  if (typeof window === "undefined") return null;
  try {
    return asLanguageMode(new URLSearchParams(window.location.search).get("lang"));
  } catch {
    return null;
  }
};

/**
 * Rewrites legacy or locale-style query values (`?lang=zh`, `?lang=tc`,
 * `?lang=ja`, `?lang=zh-HK` …) to the canonical `cn` / `hk` / `tw` / `jp` value.
 */
const canonicalizeQueryLanguage = (): LanguageMode | null => {
  if (typeof window === "undefined") return null;
  try {
    const url = new URL(window.location.href);
    const raw = url.searchParams.get("lang");
    if (!raw) return null;
    const mode = asLanguageMode(raw);
    if (!mode) return null;
    if (raw.trim().toLowerCase() !== mode) {
      url.searchParams.set("lang", mode);
      window.history.replaceState(
        window.history.state,
        "",
        `${url.pathname}${url.search}${url.hash}`
      );
    }
    return mode;
  } catch {
    return null;
  }
};

const readStoredLanguage = (): LanguageMode | null => {
  if (typeof window === "undefined") return null;
  try {
    return asLanguageMode(window.localStorage.getItem(LANGUAGE_STORAGE_KEY));
  } catch {
    return null;
  }
};

/**
 * Uses the visitor's first language preference:
 * - `zh-HK` / `zh-MO` / `yue…` opens `hk` (Hong Kong Cantonese / Traditional),
 * - `zh-TW` / `zh-Hant…` opens `tw` (Taiwan Traditional),
 * - `zh-CN` / `zh-SG` / `zh-Hans…` / `zh` opens `cn` (Simplified Chinese),
 * - `ja…` opens `jp` (Japanese),
 * - every other locale (Korean, English, …) keeps the bilingual default.
 */
export const detectBrowserLanguage = (): LanguageMode => {
  if (typeof navigator === "undefined") return "default";
  const candidates = [
    ...(Array.isArray(navigator.languages) ? navigator.languages : []),
    navigator.language,
  ]
    .filter(Boolean)
    .map((value) => String(value).toLowerCase().replace(/_/g, "-"));

  for (const candidate of candidates) {
    if (isHongKongLocale(candidate)) return "hk";
    if (isTaiwanLocale(candidate)) return "tw";
    if (candidate.startsWith("zh")) return "cn";
    if (candidate.startsWith("ja")) return "jp";
    return "default";
  }
  return "default";
};

const resolveInitialLanguage = (): LanguageMode =>
  readQueryLanguage() ?? readStoredLanguage() ?? detectBrowserLanguage();

interface LanguageContextValue {
  lang: LanguageMode;
  setLang: (next: LanguageMode) => void;
  /** True for the Chinese, Hong Kong, Taiwan and Japanese modes. */
  localized: boolean;
  htmlLang: string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  const [lang, setLangState] = useState<LanguageMode>(() => resolveInitialLanguage());

  // A `?lang=` link is a deliberate choice, so remember it for the next visit.
  // Legacy values (`zh`, `tc`, `ja`, `zh-HK` …) are rewritten in the address bar too.
  useEffect(() => {
    const fromQuery = canonicalizeQueryLanguage();
    if (!fromQuery) return;
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, fromQuery);
    } catch {
      // Storage can be unavailable (private mode); the URL still decides.
    }
  }, []);

  // Move a stored legacy value (`zh` → `cn`, `tc` → `hk`, `ja` → `jp`) to the new code.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
      if (raw && raw !== lang && asLanguageMode(raw) === lang) {
        window.localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
      }
    } catch {
      // ignore storage failures
    }
  }, [lang]);

  // Keep <html lang> and a data attribute (used for the CJK font stacks) in step.
  useEffect(() => {
    document.documentElement.lang = HTML_LANG[lang];
    document.documentElement.dataset.lang = lang;
  }, [lang]);

  const setLang = useCallback((next: LanguageMode) => {
    setLangState(next);
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, next);
    } catch {
      // ignore storage failures
    }
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has("lang")) {
        url.searchParams.set("lang", next);
        window.history.replaceState(
          window.history.state,
          "",
          `${url.pathname}${url.search}${url.hash}`
        );
      }
    } catch {
      // ignore URL failures
    }
  }, []);

  const value = useMemo<LanguageContextValue>(
    () => ({ lang, setLang, localized: lang !== "default", htmlLang: HTML_LANG[lang] }),
    [lang, setLang]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export const useLanguage = (): LanguageContextValue => {
  const context = useContext(LanguageContext);
  if (!context) {
    // Outside the provider every component falls back to the bilingual default.
    return { lang: "default", setLang: () => undefined, localized: false, htmlLang: HTML_LANG.default };
  }
  return context;
};

/** Picks the `cn` / `hk` / `tw` / `jp` value and falls back to the English (base) text when it is empty. */
export const pickLocalized = (
  lang: LanguageMode,
  base?: string | null,
  cn?: string | null,
  hk?: string | null,
  tw?: string | null,
  jp?: string | null
): string => {
  if (lang === "cn" && cn && cn.trim()) return cn;
  if (lang === "hk" && hk && hk.trim()) return hk;
  if (lang === "tw" && tw && tw.trim()) return tw;
  if (lang === "jp" && jp && jp.trim()) return jp;
  return base ?? "";
};

/** Same as pickLocalized for comma-separated sheet lists (medium, tags). */
export const pickLocalizedList = (
  lang: LanguageMode,
  base?: string[] | null,
  cn?: string[] | null,
  hk?: string[] | null,
  tw?: string[] | null,
  jp?: string[] | null
): string[] => {
  if (lang === "cn" && cn && cn.length > 0) return cn;
  if (lang === "hk" && hk && hk.length > 0) return hk;
  if (lang === "tw" && tw && tw.length > 0) return tw;
  if (lang === "jp" && jp && jp.length > 0) return jp;
  return base ?? [];
};
