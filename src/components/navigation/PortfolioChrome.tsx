import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { designer } from "@/data/designer";
import { getCv } from "@/data/cv";
import { getCollections, getProjectBySlug } from "@/data/projects";
import {
  LANGUAGE_LABELS,
  LANGUAGE_OPTIONS,
  pickLocalized,
  useLanguage,
} from "@/i18n/LanguageContext";
import { t } from "@/i18n/strings";

const navigationItems = [
  { key: "about", label: "About", to: "/" },
  { key: "design", label: "Design", to: "/design" },
  { key: "fine-arts", label: "Fine Arts", to: "/fine-arts" },
] as const;

const LanguageSwitch = () => {
  const { lang, setLang } = useLanguage();

  return (
    <div
      className="portfolio-lang"
      role="group"
      aria-label={lang === "default" ? "Language" : t(lang, "nav.language")}
    >
      {LANGUAGE_OPTIONS.map((mode) => (
        <button
          key={mode}
          type="button"
          className="portfolio-lang-button"
          aria-pressed={lang === mode}
          lang={
            mode === "cn"
              ? "zh-CN"
              : mode === "hk"
                ? "zh-HK"
                : mode === "tw"
                  ? "zh-TW"
                  : mode === "jp"
                    ? "ja"
                    : undefined
          }
          onClick={() => setLang(mode)}
        >
          {LANGUAGE_LABELS[mode]}
        </button>
      ))}
    </div>
  );
};

export const PortfolioHeader = () => {
  const { pathname } = useLocation();
  const { lang, localized } = useLanguage();
  const activePath = pathname === "/about" || pathname === "/cv" ? "/" : pathname;
  // Project detail pages highlight the collection the work belongs to.
  const projectSlug = pathname.startsWith("/projects/")
    ? pathname.slice("/projects/".length).split("/")[0]
    : null;
  const activeProject = projectSlug ? getProjectBySlug(projectSlug) : undefined;
  const navPath =
    activeProject && (activeProject.category === "design" || activeProject.category === "fine-arts")
      ? `/${activeProject.category}`
      : activePath;
  const prefersReducedMotion = useReducedMotion();
  const activeIndex = navigationItems.findIndex(({ to }) => to === navPath);
  const centerIndex = activeIndex >= 0 ? activeIndex : 1;
  const navRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const activeLinkRef = useRef<HTMLAnchorElement>(null);
  const [offset, setOffset] = useState(0);

  // In the localized modes the menu labels come from the Google Sheet
  // (intro tab titles), falling back to the built-in defaults.
  const cvContent = getCv();
  const collections = getCollections();
  const localizedLabel = (
    key: (typeof navigationItems)[number]["key"],
    fallback: string,
    cn: string,
    hk: string,
    tw: string,
    jp: string
  ) => {
    if (lang === "default") return fallback;
    return pickLocalized(lang, fallback, cn, hk, tw, jp);
  };
  const designCollection = collections.find((item) => item.category === "design");
  const fineArtsCollection = collections.find((item) => item.category === "fine-arts");
  const navigationLabels: Record<(typeof navigationItems)[number]["key"], string> = {
    about: localizedLabel(
      "about",
      "About",
      cvContent.aboutTitleCn || "关于",
      cvContent.aboutTitleHk || "關於",
      cvContent.aboutTitleTw || "關於",
      cvContent.aboutTitleJp || "プロフィール"
    ),
    design: localizedLabel(
      "design",
      "Design",
      designCollection?.titleCn || "设计",
      designCollection?.titleHk || "設計",
      designCollection?.titleTw || "設計",
      designCollection?.titleJp || "デザイン"
    ),
    "fine-arts": localizedLabel(
      "fine-arts",
      "Fine Arts",
      fineArtsCollection?.titleCn || "纯艺术",
      fineArtsCollection?.titleHk || "純藝術",
      fineArtsCollection?.titleTw || "純藝術",
      fineArtsCollection?.titleJp || "ファインアート"
    ),
  };

  useLayoutEffect(() => {
    const nav = navRef.current;
    const track = trackRef.current;
    const activeLink = activeLinkRef.current;
    if (!nav || !track || !activeLink) return;

    const centerActiveLink = () => {
      const navBounds = nav.getBoundingClientRect();
      const linkBounds = activeLink.getBoundingClientRect();
      const delta = navBounds.left + navBounds.width / 2 - (linkBounds.left + linkBounds.width / 2);
      const currentOffset = new DOMMatrixReadOnly(getComputedStyle(track).transform).m41;
      let nextOffset = currentOffset + delta;
      if (localized) {
        // Translated menu labels are longer; when the whole menu fits inside the
        // header, keep every tab in view instead of centring one past the edge.
        const slack = Math.max(0, (navBounds.width - track.scrollWidth) / 2);
        nextOffset = Math.min(slack, Math.max(-slack, nextOffset));
      }
      setOffset(nextOffset);
    };

    centerActiveLink();
    const observer = new ResizeObserver(centerActiveLink);
    observer.observe(nav);
    observer.observe(activeLink);
    window.addEventListener("resize", centerActiveLink);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", centerActiveLink);
    };
  }, [activePath, lang, localized]);

  const renderLink = (
    { key, to }: (typeof navigationItems)[number],
    isActive: boolean,
    isCentered: boolean
  ) => (
    <Link
      key={to}
      to={to}
      className="portfolio-nav-link"
      aria-current={isActive ? "page" : undefined}
      ref={isCentered ? activeLinkRef : undefined}
    >
      {isActive && (
        <motion.span
          className="portfolio-nav-indicator"
          layoutId="portfolio-nav-indicator"
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { type: "spring", stiffness: 380, damping: 34 }
          }
          aria-hidden="true"
        />
      )}
      <span className="portfolio-nav-label">{navigationLabels[key]}</span>
    </Link>
  );

  return (
    <header className="portfolio-header">
      <div className="portfolio-ruler" aria-hidden="true" />
      <div className="portfolio-header-row">
        <nav
          ref={navRef}
          className="portfolio-nav"
          aria-label={lang === "default" ? "Primary navigation" : t(lang, "nav.primary")}
        >
          <LayoutGroup id="portfolio-navigation">
            <motion.div
              ref={trackRef}
              className="portfolio-nav-track"
              animate={{ x: offset }}
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : { type: "spring", stiffness: 220, damping: 30 }
              }
            >
              {navigationItems.map((item, index) =>
                renderLink(item, index === activeIndex, index === centerIndex)
              )}
            </motion.div>
          </LayoutGroup>
        </nav>
        <LanguageSwitch />
      </div>
    </header>
  );
};

const copyText = async (text: string) => {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the legacy selection-based copy below.
  }

  try {
    const field = document.createElement("textarea");
    field.value = text;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.top = "0";
    field.style.opacity = "0";
    document.body.appendChild(field);
    field.select();
    const copied = document.execCommand("copy");
    document.body.removeChild(field);
    return copied;
  } catch {
    return false;
  }
};

export const PortfolioFooter = () => {
  const [copied, setCopied] = useState(false);
  const resetTimer = useRef<number>();
  const { lang } = useLanguage();

  useEffect(() => () => window.clearTimeout(resetTimer.current), []);

  const handleCopyEmail = async () => {
    if (!(await copyText(designer.email))) return;
    setCopied(true);
    window.clearTimeout(resetTimer.current);
    resetTimer.current = window.setTimeout(() => setCopied(false), 1800);
  };

  const copyLabel = lang === "default" ? "Copied ✓" : t(lang, "footer.copied");
  const copiedAria = lang === "default" ? "Email address copied" : t(lang, "footer.emailCopied");
  const copyAria =
    lang === "default"
      ? `Copy email address ${designer.email}`
      : `${t(lang, "footer.copyEmail")} ${designer.email}`;
  const copyTitle = lang === "default" ? "Copy email address" : t(lang, "footer.copyEmail");

  return (
    <footer className="portfolio-footer">
      <span>© {new Date().getFullYear()} {designer.name}</span>
      <nav aria-label={lang === "default" ? "Social links" : t(lang, "footer.social")}>
        <button
          type="button"
          className={`footer-email-copy${copied ? " is-copied" : ""}`}
          onClick={handleCopyEmail}
          aria-label={copied ? copiedAria : copyAria}
          title={copyTitle}
        >
          <span aria-live="polite">{copied ? copyLabel : designer.email}</span>
        </button>
        {designer.socialLinks.instagram && (
          <a href={designer.socialLinks.instagram} target="_blank" rel="noreferrer">Instagram</a>
        )}
        {designer.socialLinks.threads && (
          <a href={designer.socialLinks.threads} target="_blank" rel="noreferrer">Threads</a>
        )}
        {designer.socialLinks.linkedin && (
          <a href={designer.socialLinks.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
        )}
        {designer.socialLinks.github && (
          <a href={designer.socialLinks.github} target="_blank" rel="noreferrer">GitHub</a>
        )}
      </nav>
    </footer>
  );
};
