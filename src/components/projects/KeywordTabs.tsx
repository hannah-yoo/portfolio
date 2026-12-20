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
  if (keywords.length === 0) return null;

  return (
    <div
      className="work-keywords"
      role="group"
      aria-label={localized ? t(lang, "keywords.label") : "Browse works by keyword"}
    >
      <button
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
