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
 * The portfolio's three language modes:
 * - `default`: the bilingual Korean + English layout the site has always shown.
 * - `zh`: Simplified Chinese (CV / intro from the Google Sheet `zh` columns; artwork text from `project-translations-zh-ja.json`).
 * - `ja`: Japanese (CV / intro from the Google Sheet `ja` columns; artwork text from `project-translations-zh-ja.json`).
 */
export type LanguageMode = "default" | "zh" | "ja";

export const LANGUAGE_STORAGE_KEY = "portfolio-lang";

export const LANGUAGE_OPTIONS: LanguageMode[] = ["default", "zh", "ja"];

export const LANGUAGE_LABELS: Record<LanguageMode, string> = {
  default: "KR·EN",
  zh: "中文",
  ja: "日本語",
};

export const HTML_LANG: Record<LanguageMode, string> = {
  default: "ko",
  zh: "zh-CN",
  ja: "ja",
};

const asLanguageMode = (value: string | null | undefined): LanguageMode | null => {
  if (!value) return null;
  const normalized = value.trim().toLowerCase();
  if (normalized === "zh" || normalized === "zh-cn" || normalized === "zh-hans") return "zh";
  if (normalized === "ja" || normalized === "ja-jp") return "ja";
  if (normalized === "default" || normalized === "ko" || normalized === "en") return "default";
  return null;
};

/** `?lang=zh|ja|default` wins over everything stored or detected. */
const readQueryLanguage = (): LanguageMode | null => {
  if (typeof window === "undefined") return null;
  try {
    return asLanguageMode(new URLSearchParams(window.location.search).get("lang"));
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
 * Uses the visitor's first language preference: a `zh*` locale opens the Chinese
 * version, `ja*` opens Japanese, and every other locale (Korean, English, …)
 * keeps the bilingual default.
 */
export const detectBrowserLanguage = (): LanguageMode => {
  if (typeof navigator === "undefined") return "default";
  const candidates = [
    ...(Array.isArray(navigator.languages) ? navigator.languages : []),
    navigator.language,
  ]
    .filter(Boolean)
    .map((value) => String(value).toLowerCase());

  for (const candidate of candidates) {
    if (candidate.startsWith("zh")) return "zh";
    if (candidate.startsWith("ja")) return "ja";
    return "default";
  }
  return "default";
};

const resolveInitialLanguage = (): LanguageMode =>
  readQueryLanguage() ?? readStoredLanguage() ?? detectBrowserLanguage();

interface LanguageContextValue {
  lang: LanguageMode;
  setLang: (next: LanguageMode) => void;
  /** True for the Chinese and Japanese modes. */
  localized: boolean;
  htmlLang: string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  const [lang, setLangState] = useState<LanguageMode>(() => resolveInitialLanguage());

  // A `?lang=` link is a deliberate choice, so remember it for the next visit.
  useEffect(() => {
    const fromQuery = readQueryLanguage();
    if (!fromQuery) return;
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, fromQuery);
    } catch {
      // Storage can be unavailable (private mode); the URL still decides.
    }
  }, []);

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

/** Picks the `zh` / `ja` value and falls back to the English (base) text when it is empty. */
export const pickLocalized = (
  lang: LanguageMode,
  base?: string | null,
  zh?: string | null,
  ja?: string | null
): string => {
  if (lang === "zh" && zh && zh.trim()) return zh;
  if (lang === "ja" && ja && ja.trim()) return ja;
  return base ?? "";
};

/** Same as pickLocalized for comma-separated sheet lists (medium). */
export const pickLocalizedList = (
  lang: LanguageMode,
  base?: string[] | null,
  zh?: string[] | null,
  ja?: string[] | null
): string[] => {
  if (lang === "zh" && zh && zh.length > 0) return zh;
  if (lang === "ja" && ja && ja.length > 0) return ja;
  return base ?? [];
};
