import { useEffect, useRef } from "react";
import type { Keyword } from "@/data/keywords";
import { pickLocalized, useLanguage } from "@/i18n/LanguageContext";
import { t } from "@/i18n/strings";

interface KeywordTabsProps {
  keywords: Keyword[];
  /** Normalized key of the selected keyword, or null for "All". */
  activeKey: string | null;
  onSelect: (keyword: Keyword | null) => void;
}

/**
 * Keyword filter tabs for the work index. `All` comes first and the pinned
 * keywords (`Editorial Design`) lead the rest of the list; each tab is a pill
 * that mirrors the artwork tag buttons of the detail page.
 */
export const KeywordTabs = ({ keywords, activeKey, onSelect }: KeywordTabsProps) => {
  const { lang, localized } = useLanguage();
  const barRef = useRef<HTMLDivElement>(null);
  const activeTabRef = useRef<HTMLButtonElement>(null);

  // Phones scroll the bar on one line: when a shared `?tag=` link opens on a
  // keyword that sits past the right edge, bring its tab into view.
  useEffect(() => {
    const bar = barRef.current;
    const tab = activeTabRef.current;
    if (!bar || !tab) return;
    if (bar.scrollWidth <= bar.clientWidth + 1) return;
    const target = tab.offsetLeft - (bar.clientWidth - tab.offsetWidth) / 2;
    const left = Math.max(0, Math.min(target, bar.scrollWidth - bar.clientWidth));
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    bar.scrollTo({ left, behavior: reduced ? "auto" : "smooth" });
  }, [activeKey, keywords.length, localized]);

  if (keywords.length === 0) return null;

  return (
    <div
      ref={barRef}
      className="work-keywords"
      role="group"
      aria-label={localized ? t(lang, "keywords.label") : "Browse works by keyword"}
    >
      <button
        ref={activeKey === null ? activeTabRef : undefined}
        type="button"
        className="work-keyword-tab"
        aria-pressed={activeKey === null}
        onClick={() => {
          if (activeKey !== null) onSelect(null);
        }}
      >
        {localized ? (
          <span>{t(lang, "keywords.all")}</span>
        ) : (
          <>
            <span>All</span>
            <span lang="ko">전체</span>
          </>
        )}
      </button>
      {keywords.map((keyword) => (
        <button
          ref={activeKey === keyword.key ? activeTabRef : undefined}
          key={keyword.key}
          type="button"
          className="work-keyword-tab"
          aria-pressed={activeKey === keyword.key}
          onClick={() => {
            if (activeKey !== keyword.key) onSelect(keyword);
          }}
        >
          {localized ? (
            <span>
              {pickLocalized(lang, keyword.tag, keyword.cn, keyword.hk, keyword.tw, keyword.jp)}
            </span>
          ) : (
            <>
              <span>{keyword.tag}</span>
              {keyword.ko && <span lang="ko">{keyword.ko}</span>}
            </>
          )}
        </button>
      ))}
    </div>
  );
};
