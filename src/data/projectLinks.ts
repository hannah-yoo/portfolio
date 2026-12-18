export interface ProjectExternalLink {
  /** Short English label shown on the button. */
  label: string;
  /** Korean label shown beside it, matching the site's bilingual meta. */
  labelKo: string;
  href: string;
}

/**
 * Outbound links that belong to a project's live presence (eBook viewer,
 * store, etc.), keyed by project slug. Kept out of the Airtable JSON so a
 * sync never overwrites them.
 */
export const projectExternalLinks: Record<string, ProjectExternalLink[]> = {
  "wardrobes-spaces-documents": [
    {
      label: "eBook preview",
      labelKo: "이북 미리보기",
      href: "https://hannah-yoo.github.io/jang-ebook/",
    },
    {
      label: "Editor H store",
      labelKo: "에디터 H 스토어",
      href: "https://hannah-yoo.github.io/Editor-H/",
    },
  ],
};
