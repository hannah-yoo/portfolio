import { useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Link } from "react-router-dom";
import { PageTransition } from "@/components/animations/PageTransition";
import { PortfolioFooter } from "@/components/navigation/PortfolioChrome";
import { SignatureWordmark } from "@/components/about/SignatureWordmark";
import { getCv, loadCv, CvContent, CvEntry } from "@/data/cv";
import { designer } from "@/data/designer";
import { useTheme } from "next-themes";
import { List, ListFilter, Moon, Sun } from "lucide-react";
import { bilingualLayoutClass } from "@/lib/bilingual";
import { pickLocalized, useLanguage } from "@/i18n/LanguageContext";
import { t, type UiKey } from "@/i18n/strings";

interface HyParticle {
  id: number;
  x: number;
  y: number;
  endX: number;
  endY: number;
  rotation: number;
}

type CvGroupKey = "education" | "experience" | "exhibition" | "other";

interface CvGroupDefinition {
  key: CvGroupKey;
  label: string;
  labelKo: string;
  keywords: string[];
}

const cvGroupDefinitions: CvGroupDefinition[] = [
  {
    key: "education",
    label: "Education",
    labelKo: "학력",
    keywords: ["education", "educations", "academic", "학력", "학업"],
  },
  {
    key: "experience",
    label: "Experience",
    labelKo: "업무경험",
    keywords: [
      "experience",
      "experiences",
      "work",
      "work experience",
      "professional experience",
      "career",
      "경력",
      "업무경험",
      "업무 경험",
    ],
  },
  {
    key: "exhibition",
    label: "Exhibition",
    labelKo: "전시",
    keywords: ["exhibition", "exhibitions", "전시", "전시회"],
  },
  { key: "other", label: "Other", labelKo: "기타", keywords: [] },
];

const cvGroupLabelKeys: Record<CvGroupKey, UiKey> = {
  education: "cv.group.education",
  experience: "cv.group.experience",
  exhibition: "cv.group.exhibition",
  other: "cv.group.other",
};

const normalizeCvCategory = (category?: string) =>
  (category || "").toLowerCase().replace(/\s+/g, " ").trim();

const resolveCvGroupKey = (category?: string): CvGroupKey => {
  const normalized = normalizeCvCategory(category);
  if (!normalized) return "other";
  const tokens = normalized.split(/[,/·|]/).map((token) => token.trim()).filter(Boolean);
  for (const definition of cvGroupDefinitions) {
    if (
      definition.keywords.some(
        (keyword) => tokens.includes(keyword) || normalized.includes(keyword)
      )
    ) {
      return definition.key;
    }
  }
  return "other";
};

const groupCvEntries = (entries: CvEntry[]) =>
  cvGroupDefinitions
    .map((definition) => ({
      ...definition,
      entries: entries.filter((entry) => resolveCvGroupKey(entry.category) === definition.key),
    }))
    .filter((group) => group.entries.length > 0);

const Index = () => {
  const [cvContent, setCvContent] = useState<CvContent>(getCv());
  const [experienceOnly, setExperienceOnly] = useState(false);
  const cvGroups = groupCvEntries(cvContent.entries);
  const hasExperienceGroup = cvGroups.some((group) => group.key === "experience");
  const showCvToggle = hasExperienceGroup && cvGroups.length > 1;
  const visibleCvGroups =
    experienceOnly && showCvToggle
      ? cvGroups.filter((group) => group.key === "experience")
      : cvGroups;
  const cvColumns = [
    { key: "education", groups: visibleCvGroups.filter((group) => group.key === "education") },
    { key: "career", groups: visibleCvGroups.filter((group) => group.key !== "education") },
  ].filter((column) => column.groups.length > 0);
  const [particles, setParticles] = useState<HyParticle[]>([]);
  const particleId = useRef(0);
  const lastPointer = useRef<{ x: number; y: number } | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const { resolvedTheme, setTheme } = useTheme();
  const { lang, localized } = useLanguage();

  useEffect(() => {
    let active = true;

    void loadCv().then((loadedCv) => {
      if (active) setCvContent(loadedCv);
    });

    return () => {
      active = false;
    };
  }, []);

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse" || prefersReducedMotion) return;

    const previous = lastPointer.current;
    const x = event.clientX;
    const y = event.clientY;

    if (previous && Math.hypot(x - previous.x, y - previous.y) < 34) return;

    lastPointer.current = { x, y };
    const id = particleId.current++;
    const drift = Math.sin(id * 2.37) * 24;
    const endX = Math.max(14, Math.min(window.innerWidth - 14, x + drift));

    setParticles((current) => [
      ...current.slice(-71),
      {
        id,
        x,
        y,
        endX,
        endY: Math.max(y, window.innerHeight - 32 - (id % 4) * 7),
        rotation: Math.sin(id * 1.73) * 36,
      },
    ]);
  };

  const themeLabel = localized
    ? resolvedTheme === "dark"
      ? t(lang, "about.light")
      : t(lang, "about.dark")
    : resolvedTheme === "dark"
      ? "Light"
      : "Dark";
  const themeAriaLabel = localized
    ? resolvedTheme === "dark"
      ? t(lang, "about.switchToLight")
      : t(lang, "about.switchToDark")
    : resolvedTheme === "dark"
      ? "Switch to light mode"
      : "Switch to dark mode";
  const localizedIntro = pickLocalized(
    lang,
    cvContent.intro || designer.bio,
    cvContent.introCn,
    cvContent.introHk,
    cvContent.introTw,
    cvContent.introJp
  );
  const localizedPostscript = pickLocalized(
    lang,
    cvContent.postscript,
    cvContent.postscriptCn,
    cvContent.postscriptHk,
    cvContent.postscriptTw,
    cvContent.postscriptJp
  );

  return (
    <PageTransition>
      <div className="portfolio-shell">
        <div className="hy-particle-layer" aria-hidden="true">
          {particles.map((particle) => (
            <motion.span
              className="hy-particle"
              key={particle.id}
              style={{ left: particle.x, top: particle.y }}
              initial={{ opacity: 0, scale: 0.6, rotate: particle.rotation }}
              animate={{
                opacity: 0.9,
                scale: 1,
                left: particle.endX,
                top: [
                  particle.y,
                  particle.endY - 18,
                  particle.endY,
                  particle.endY - 10,
                  particle.endY,
                ],
                rotate: particle.rotation + 90,
              }}
              transition={{
                opacity: { duration: 0.18 },
                scale: { duration: 0.3, ease: "easeOut" },
                left: { duration: 1.25, ease: "easeOut" },
                top: {
                  duration: 1.35,
                  times: [0, 0.68, 0.82, 0.92, 1],
                  ease: ["easeIn", "easeOut", "easeOut", "easeIn"],
                },
                rotate: { duration: 1.25, ease: "easeOut" },
              }}
            >
              HY
            </motion.span>
          ))}
        </div>
        <main id="main-content" className="portfolio-about" onPointerMove={handlePointerMove}>
          <section className="about-intro">
            <h1 className="portfolio-title about-title">
              <span className="about-title-name">{designer.name}</span>
              <span className="about-title-ko" lang="ko">유해나</span>
            </h1>
            {localized ? (
              localizedIntro && <p className="portfolio-lede">{localizedIntro}</p>
            ) : (
              <>
                <p className="portfolio-lede">{cvContent.intro || designer.bio}</p>
                {cvContent.introKo && (
                  <p className="portfolio-lede bilingual-secondary" lang="ko">{cvContent.introKo}</p>
                )}
              </>
            )}
            {localized
              ? localizedPostscript && <p className="portfolio-postscript">{localizedPostscript}</p>
              : cvContent.postscript && <p className="portfolio-postscript">{cvContent.postscript}</p>}
            <div className="about-built-by">
              <button
                type="button"
                className="theme-toggle"
                onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
                aria-label={themeAriaLabel}
                aria-pressed={resolvedTheme === "dark"}
              >
                {resolvedTheme === "dark" ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
                <span>{themeLabel}</span>
              </button>
            </div>
          </section>

          {cvGroups.length > 0 && (
            <section className="about-cv" aria-labelledby="cv-heading">
              <div className="about-section-heading">
                <h2 id="cv-heading">
                  CV
                </h2>
                {showCvToggle && (
                  <button
                    type="button"
                    className="about-cv-toggle"
                    onClick={() => setExperienceOnly((current) => !current)}
                    aria-controls="cv-groups"
                    aria-label={
                      experienceOnly
                        ? localized
                          ? t(lang, "cv.toggle.showAll")
                          : "Show all CV sections"
                        : localized
                          ? t(lang, "cv.toggle.showExperienceOnly")
                          : "Show experience only"
                    }
                    data-state={experienceOnly ? "experience" : "all"}
                  >
                    {experienceOnly ? <List aria-hidden="true" /> : <ListFilter aria-hidden="true" />}
                    {localized ? (
                      <span>
                        {experienceOnly ? t(lang, "cv.toggle.all") : t(lang, "cv.toggle.experienceOnly")}
                      </span>
                    ) : (
                      <span className="bilingual-inline">
                        <span>{experienceOnly ? "All" : "Experience only"}</span>
                        <span lang="ko" className="project-inline-ko">
                          {experienceOnly ? "전체" : "업무경험만"}
                        </span>
                      </span>
                    )}
                  </button>
                )}
              </div>
              <div className="about-cv-groups" id="cv-groups">
                {cvColumns.map((column) => (
                  <div className="about-cv-col" key={column.key}>
                    {column.groups.map((group) => (
                      <div className="about-cv-group" key={group.key}>
                        <h3 className="about-cv-group-heading" id={`cv-group-${group.key}`}>
                          {localized ? (
                            <span>{t(lang, cvGroupLabelKeys[group.key])}</span>
                          ) : (
                            <span className={bilingualLayoutClass(group.label, group.labelKo)}>
                              <span>{group.label}</span>
                              <span lang="ko" className="project-inline-ko">{group.labelKo}</span>
                            </span>
                          )}
                        </h3>
                        <ul className="about-cv-list" aria-labelledby={`cv-group-${group.key}`}>
                          {group.entries.map((entry) => (
                            <li key={entry.id}>
                              <span className="about-cv-year">{entry.year}</span>
                              {localized ? (
                                <div>
                                  <h4>
                                    <span>{pickLocalized(lang, entry.title, entry.titleCn, entry.titleHk, entry.titleTw, entry.titleJp)}</span>
                                  </h4>
                                  <p>
                                    <span>
                                      {pickLocalized(lang, entry.organization, entry.organizationCn, entry.organizationHk, entry.organizationTw, entry.organizationJp)}
                                    </span>
                                  </p>
                                  {pickLocalized(lang, entry.description, entry.descriptionCn, entry.descriptionHk, entry.descriptionTw, entry.descriptionJp) && (
                                    <p className="about-cv-description">
                                      <span>
                                        {pickLocalized(lang, entry.description, entry.descriptionCn, entry.descriptionHk, entry.descriptionTw, entry.descriptionJp)}
                                      </span>
                                    </p>
                                  )}
                                </div>
                              ) : (
                                <div>
                                  <h4>
                                    <span className={bilingualLayoutClass(entry.title, entry.titleKo)}>
                                      <span>{entry.title}</span>
                                      {entry.titleKo && <span lang="ko" className="project-inline-ko">{entry.titleKo}</span>}
                                    </span>
                                  </h4>
                                  <p>
                                    <span className={bilingualLayoutClass(entry.organization, entry.organizationKo)}>
                                      <span>{entry.organization}</span>
                                      {entry.organizationKo && <span lang="ko" className="project-inline-ko">{entry.organizationKo}</span>}
                                    </span>
                                  </p>
                                  {(entry.description || entry.descriptionKo) && (
                                    <p className="about-cv-description">
                                      <span className={bilingualLayoutClass(entry.description, entry.descriptionKo)}>
                                        {entry.description && <span>{entry.description}</span>}
                                        {entry.descriptionKo && <span lang="ko" className="project-inline-ko">{entry.descriptionKo}</span>}
                                      </span>
                                    </p>
                                  )}
                                </div>
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </section>
          )}

        </main>
        <PortfolioFooter />
        <SignatureWordmark />
      </div>
    </PageTransition>
  );
};

export default Index;
