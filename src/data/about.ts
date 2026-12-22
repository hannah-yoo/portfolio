import aboutData from "./airtable-about.json";
import bundledPortrait from "@/assets/hannah-yoo-portrait.webp";

const rawPortrait = (aboutData as { portrait?: unknown } | null)?.portrait;

/**
 * Portrait URL written by `scripts/sync-airtable.mjs` from the Airtable
 * `about` table (`Portrait` attachment), then rewritten by
 * `scripts/bundle-media.mjs` to `media/<file>.webp` at build time. Empty when
 * Airtable has no portrait, in which case the bundled WebP is used instead.
 */
export const airtableAboutPortrait =
  typeof rawPortrait === "string" ? rawPortrait.trim() : "";

/** Bundled WebP fallback (src/assets/hannah-yoo-portrait.webp). */
export const bundledAboutPortrait = bundledPortrait;
