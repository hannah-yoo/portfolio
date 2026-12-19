import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Link, useParams } from "react-router-dom";
import { PageTransition } from "@/components/animations/PageTransition";
import { MasonryGrid } from "@/components/layout/MasonryGrid";
import { PortfolioFooter } from "@/components/navigation/PortfolioChrome";
import { ProjectImageFrame } from "@/components/projects/ProjectImageFrame";
import { getAllProjects, loadProjects } from "@/data/projects";
import { Project } from "@/types";
import { resolveAssetUrl } from "@/lib/utils";
import { getCollections } from "@/data/projects";
import { getProjectWebsiteUrl } from "@/lib/projectWebsite";
import { bilingualLayoutClass } from "@/lib/bilingual";
import { pickLocalized, useLanguage } from "@/i18n/LanguageContext";
import { t } from "@/i18n/strings";

type CollectionKind = "design" | "fine-arts" | "photography-video";

interface CollectionProps {
  kind?: CollectionKind;
}

const WorkCard = ({ project, index }: { project: Project; index: number }) => {
  const prefersReducedMotion = useReducedMotion();
  const websiteUrl = getProjectWebsiteUrl(project);
  const { lang, localized } = useLanguage();
  const title = localized
    ? pickLocalized(lang, project.title, project.titleCn, project.titleHk, project.titleTw, project.titleJp)
    : project.title;
  const subtitle = localized ? project.subtitle || "" : project.subtitle;

  return (
    <motion.div
      className="work-card-shell"
      initial={prefersReducedMotion ? false : "hidden"}
      whileInView={prefersReducedMotion ? undefined : "visible"}
      variants={prefersReducedMotion ? undefined : { hidden: {}, visible: {} }}
      viewport={{ once: true, amount: 0.15 }}
    >
      <motion.div
        variants={prefersReducedMotion ? undefined : {
          hidden: { opacity: 0, y: 32 },
          visible: { opacity: 1, y: 0 },
        }}
        transition={{ duration: 0.65, delay: (index % 4) * 0.08, ease: [0.22, 0.61, 0.36, 1] }}
      >
        <Link className="work-card group" to={`/projects/${project.slug}`}>
          {(websiteUrl || project.heroImage) && (
            <div className={`work-image${websiteUrl ? " work-image-live" : ""}`}>
              {websiteUrl ? (
                <iframe
                  className="work-site-thumbnail"
                  src={websiteUrl}
                  title={`${project.title} website thumbnail`}
                  loading="lazy"
                  tabIndex={-1}
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  sandbox="allow-forms allow-popups allow-scripts allow-same-origin"
                />
              ) : (
                <ProjectImageFrame
                  src={resolveAssetUrl(project.heroImage)}
                  alt={project.title}
                  fit="natural"
                  fillBackground={false}
                />
              )}
            </div>
          )}
          <div className="work-card-caption">
            <div>
              <h2 className="project-bilingual-line">
                {localized ? (
                  <span>{title}</span>
                ) : (
                  <span className={bilingualLayoutClass(project.title, project.titleKo)}>
                    <span>{project.title}</span>
                    {project.titleKo && <span className="project-inline-ko" lang="ko">{project.titleKo}</span>}
                  </span>
                )}
              </h2>
              {subtitle && (
                <p className="project-bilingual-line">
                  {localized ? (
                    <span>{subtitle}</span>
                  ) : (
                    <span className={bilingualLayoutClass(project.subtitle, project.subtitleKo)}>
                      <span>{project.subtitle}</span>
                      {project.subtitleKo && <span className="project-inline-ko" lang="ko">{project.subtitleKo}</span>}
                    </span>
                  )}
                </p>
              )}
            </div>
            <span>{project.year}</span>
          </div>
        </Link>
      </motion.div>
    </motion.div>
  );
};

const Collection = ({ kind }: CollectionProps) => {
  const { tag } = useParams<{ tag: string }>();
  const [projects, setProjects] = useState<Project[]>(getAllProjects());
  const details = kind ? getCollections().find((collection) => collection.category === kind) : undefined;
  const { lang, localized } = useLanguage();
  const normalizeTag = (value: string) => value.trim().normalize("NFKC").toLocaleLowerCase();
  const tagProjects = tag
    ? projects.filter((project) =>
        project.tags?.some((projectTag) => normalizeTag(projectTag) === normalizeTag(tag))
      )
    : [];
  const localizedTag = tag
    ? tagProjects
        .map((project) => {
          const index = project.tags?.findIndex(
            (projectTag) => normalizeTag(projectTag) === normalizeTag(tag)
          ) ?? -1;
          if (index < 0) return undefined;
          if (lang === "cn") return project.tagsCn?.[index];
          if (lang === "hk") return project.tagsHk?.[index];
          if (lang === "tw") return project.tagsTw?.[index];
          if (lang === "jp") return project.tagsJp?.[index];
          return project.tagsKo?.[index];
        })
        .find(Boolean)
    : undefined;

  useEffect(() => {
    let active = true;

    void loadProjects().then((loadedProjects) => {
      if (active) setProjects(loadedProjects);
    });

    return () => {
      active = false;
    };
  }, []);

  const collectionProjects = useMemo(() => {
    if (tag) {
      return projects.filter((project) =>
        project.tags?.some((projectTag) => normalizeTag(projectTag) === normalizeTag(tag))
      );
    }
    if (!kind) return [];
    return projects.filter((project) => project.category === kind);
  }, [kind, projects, tag]);

  const collectionTitle = details?.title;
  const collectionTitleKo = details?.titleKo;
  const collectionTitleLocalized = pickLocalized(
    lang,
    details?.title,
    details?.titleCn,
    details?.titleHk,
    details?.titleTw,
    details?.titleJp
  );
  const collectionDescriptionLocalized = pickLocalized(
    lang,
    details?.description,
    details?.descriptionCn,
    details?.descriptionHk,
    details?.descriptionTw,
    details?.descriptionJp
  );

  return (
    <PageTransition>
      <div className="portfolio-shell">
        <main id="main-content" className={`portfolio-page${tag ? " portfolio-tag-page" : ""}`}>
          <div className="portfolio-page-heading">
            <div className="collection-heading-copy">
              <h1 className="portfolio-title project-title-bilingual">
                {localized ? (
                  <span>{tag ? localizedTag || tag : collectionTitleLocalized}</span>
                ) : (
                  <span className={bilingualLayoutClass(tag ?? collectionTitle, tag ? localizedTag : collectionTitleKo)}>
                    {tag ?? collectionTitle}
                    {(tag ? localizedTag : collectionTitleKo) && (
                      <span className="project-inline-ko" lang="ko">{tag ? localizedTag : collectionTitleKo}</span>
                    )}
                  </span>
                )}
              </h1>
              {tag ? (
                localized ? (
                  <div className="collection-description">
                    <p className="collection-description-en">{t(lang, "collection.taggedWith")}</p>
                  </div>
                ) : (
                  <div className="collection-description">
                    <p className="collection-description-en">Projects tagged with</p>
                    <p className="collection-description-ko" lang="ko">이 태그가 포함된 작업</p>
                  </div>
                )
              ) : localized ? (
                <div className="collection-description">
                  <p className="collection-description-en">{collectionDescriptionLocalized}</p>
                </div>
              ) : (
                <div className="collection-description">
                  <p className="collection-description-en">{details?.description}</p>
                  <p className="collection-description-ko" lang="ko">{details?.descriptionKo}</p>
                </div>
              )}
            </div>
          </div>

          {collectionProjects.length > 0 ? (
            <MasonryGrid
              items={collectionProjects}
              getKey={(project) => project.id}
              renderItem={(project, index) => <WorkCard project={project} index={index} />}
            />
          ) : (
            <div className="portfolio-empty">
              {localized ? (
                tag ? (
                  <>
                    <h2>{t(lang, "collection.emptyTagHeading")}</h2>
                    <p>{t(lang, "collection.emptyTagNote")}</p>
                  </>
                ) : (
                  <>
                    <h2>{t(lang, "collection.emptyHeading")}</h2>
                    <p className="portfolio-empty-note">{t(lang, "collection.emptyNote")}</p>
                  </>
                )
              ) : tag ? (
                <>
                  <h2 className="project-bilingual-line">
                    <span>No projects yet</span>
                    <span className="project-inline-ko" lang="ko">아직 등록된 작업이 없습니다</span>
                  </h2>
                  <p>No projects use this tag yet.</p>
                </>
              ) : (
                <>
                  <h2 className="project-bilingual-line">
                    <span>In the works</span>
                    <span className="project-inline-ko" lang="ko">작업 준비 중입니다</span>
                  </h2>
                  <p className="portfolio-empty-note">
                    <span>New work is on its way — please check back soon.</span>
                    <span lang="ko">새 작업을 준비하고 있어요. 곧 다시 보여 드릴게요.</span>
                  </p>
                </>
              )}
            </div>
          )}
        </main>
        <PortfolioFooter />
      </div>
    </PageTransition>
  );
};

export default Collection;
