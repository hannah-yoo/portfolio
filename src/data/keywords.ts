import { Project } from "@/types";

/**
 * Keywords pinned to the front of the work index keyword bar, in this order.
 * Compared against the normalized tag, so `Editorial Design`, `editorial design`
 * and `Editorial  Design` all land on the same first tab.
 */
export const PINNED_KEYWORDS = ["editorial design"];

/**
 * Artworks that lead a keyword view (normalized keyword key → project slugs).
 * The listed artworks come first, in this order, and the rest keep their
 * Airtable order so selecting the keyword always opens on the same lead work.
 */
export const KEYWORD_LEAD_SLUGS: Record<string, string[]> = {
  drawing: ["frozen-pollock-fisheries"],
};

/**
 * Compatibility forms, case and spacing should not split one keyword into two
 * tabs (or drop an artwork from a keyword view it belongs to).
 */
export const normalizeKeyword = (value: string): string =>
  value.normalize("NFKC").trim().replace(/\s+/g, " ").toLocaleLowerCase();

export interface Keyword {
  /** Tag as written in the artworks data, e.g. `Editorial Design`. */
  tag: string;
  /** Normalized key used to match projects and to pin the order. */
  key: string;
  /** Korean name, shown in the bilingual default mode. */
  ko?: string;
  cn?: string;
  hk?: string;
  tw?: string;
  jp?: string;
  /** Number of artworks carrying this keyword. */
  count: number;
}

type LocalizedField = "ko" | "cn" | "hk" | "tw" | "jp";

const LOCALIZED_FIELDS: { field: LocalizedField; column: keyof Project }[] = [
  { field: "ko", column: "tagsKo" },
  { field: "cn", column: "tagsCn" },
  { field: "hk", column: "tagsHk" },
  { field: "tw", column: "tagsTw" },
  { field: "jp", column: "tagsJp" },
];

/**
 * Collects the keyword list across the given artworks: one entry per tag,
 * pinned keywords first and the rest in alphabetical order.
 *
 * A localized name is used only when every artwork carrying the keyword spells
 * it the same way. The Korean tag column has a few rows whose count or order
 * does not line up with the English tags, so taking the first value would show
 * one artwork's mismatched name (e.g. `Product Design` labelled `드로잉`) for
 * the whole keyword; those keywords stay English-only until the data agrees.
 */
export const getPortfolioKeywords = (projects: Project[]): Keyword[] => {
  const keywords = new Map<string, Keyword>();
  const names = new Map<string, Record<LocalizedField, Set<string>>>();

  for (const project of projects) {
    if (!project.tags?.length) continue;
    const seenInProject = new Set<string>();

    project.tags.forEach((rawTag, index) => {
      const tag = String(rawTag ?? "").trim();
      const key = normalizeKeyword(tag);
      if (!key || seenInProject.has(key)) return;
      seenInProject.add(key);

      const existing = keywords.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        keywords.set(key, { tag, key, count: 1 });
        names.set(key, { ko: new Set(), cn: new Set(), hk: new Set(), tw: new Set(), jp: new Set() });
      }

      const buckets = names.get(key)!;
      for (const { field, column } of LOCALIZED_FIELDS) {
        const value = (project[column] as string[] | undefined)?.[index];
        const text = typeof value === "string" ? value.trim() : "";
        if (text) buckets[field].add(text);
      }
    });
  }

  for (const [key, keyword] of keywords) {
    const buckets = names.get(key)!;
    for (const { field } of LOCALIZED_FIELDS) {
      if (buckets[field].size === 1) {
        keyword[field] = [...buckets[field]][0];
      }
    }
  }

  return [...keywords.values()].sort((a, b) => {
    const aPinned = PINNED_KEYWORDS.indexOf(a.key);
    const bPinned = PINNED_KEYWORDS.indexOf(b.key);
    if (aPinned !== -1 || bPinned !== -1) {
      if (aPinned === -1) return 1;
      if (bPinned === -1) return -1;
      return aPinned - bPinned;
    }
    return a.tag.localeCompare(b.tag, "en", { sensitivity: "base" });
  });
};

/** All artworks that carry the keyword (any column, any section of the portfolio). */
export const getProjectsByKeyword = (projects: Project[], keywordKey: string): Project[] => {
  const matches = projects.filter((project) =>
    project.tags?.some((tag) => normalizeKeyword(String(tag ?? "")) === keywordKey)
  );
  const leadSlugs = KEYWORD_LEAD_SLUGS[keywordKey];
  if (!leadSlugs?.length) return matches;

  const bySlug = new Map(matches.map((project) => [project.slug, project]));
  const lead = leadSlugs
    .map((slug) => bySlug.get(slug))
    .filter((project): project is Project => Boolean(project));
  if (lead.length === 0) return matches;

  const leadSet = new Set(lead);
  return [...lead, ...matches.filter((project) => !leadSet.has(project))];
};
