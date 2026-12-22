import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { PageTransition } from "@/components/animations/PageTransition";
import { MasonryGrid } from "@/components/layout/MasonryGrid";
import { PortfolioFooter } from "@/components/navigation/PortfolioChrome";
import { KeywordTabs } from "@/components/projects/KeywordTabs";
import { ProjectImageFrame } from "@/components/projects/ProjectImageFrame";
import { getAllProjects, loadProjects } from "@/data/projects";
import {
  getPortfolioKeywords,
  getProjectsByKeyword,
  normalizeKeyword,
  type Keyword,
} from "@/data/keywords";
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
  const { tag: routeTag } = useParams<{ tag: string }>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [projects, setProjects] = useState<Project[]>(getAllProjects());
  const details = kind ? getCollections().find((collection) => collection.category === kind) : undefined;
  const { lang, localized } = useLanguage();

  useEffect(() => {
    let active = true;

    void loadProjects().then((loadedProjects) => {
      if (active) setProjects(loadedProjects);
    });

    return () => {
      active = false;
    };
  }, []);

  // Keyword bar: Editorial Design pinned first, then the remaining tags.
  const keywords = useMemo(() => getPortfolioKeywords(projects), [projects]);
  const keywordByKey = useMemo(
    () => new Map(keywords.map((keyword) => [keyword.key, keyword])),
    [keywords]
  );

  // A keyword view comes either from a shared `/tags/:tag` link or from the
  // `?tag=` query of a work index page (Design / Fine Arts).
  const queryTag = routeTag ? null : searchParams.get("tag");
  const queryKeyword = queryTag ? keywordByKey.get(normalizeKeyword(queryTag)) : undefined;
  const routeKeyword = routeTag ? keywordByKey.get(normalizeKeyword(routeTag)) : undefined;
  const activeKeyword = routeTag ? routeKeyword : queryKeyword;
  // On a `/tags/:tag` route the raw tag still filters when it is not a known keyword.
  const activeKey = routeTag ? normalizeKeyword(routeTag) : queryKeyword?.key ?? null;
  const tagView = Boolean(routeTag) || Boolean(queryKeyword);

  const collectionProjects = useMemo(() => {
    if (activeKey) return getProjectsByKeyword(projects, activeKey);
    if (!kind) return [];
    return projects.filter((project) => project.category === kind);
  }, [kind, projects, activeKey]);

  // The filter bar only offers tags with at least two works. On a work index
  // (Design / Fine Arts) the count is taken inside that collection, so a tag
  // with a single work there does not get a tab; a tag view (`/tags/:tag`) and
  // the unfiltered portfolio count all works. The tag that is open stays in
  // the bar even when it falls under the threshold, so a shared tag link
  // (`?tag=` or `/tags/…`) still shows which filter is applied.
  const visibleKeywords = useMemo(() => {
    const scopedProjects = kind
      ? projects.filter((project) => project.category === kind)
      : projects;
    const visibleKeys = new Set(
      getPortfolioKeywords(scopedProjects)
        .filter((keyword) => keyword.count >= 2)
        .map((keyword) => keyword.key)
    );
    return keywords.filter(
      (keyword) => visibleKeys.has(keyword.key) || keyword.key === activeKey
    );
  }, [keywords, projects, kind, activeKey]);
  const hasCollectionWorks = !kind || projects.some((project) => project.category === kind);

  const handleSelectKeyword = (keyword: Keyword | null) => {
    if (routeTag) {
      navigate(keyword ? `/tags/${encodeURIComponent(keyword.tag)}` : "/design");
      return;
    }
    const next = new URLSearchParams(searchParams);
    if (keyword) next.set("tag", keyword.tag);
    else next.delete("tag");
    if (next.toString() === searchParams.toString()) return;
    setSearchParams(next);
  };

  // Back to the page the tag view was opened from (a detail page's tag pill,
  // a previous keyword tab). A tag page opened directly has no in-app history
  // to step back into, so it falls back to the work index.
  const historyIndex = (window.history.state as { idx?: number } | null)?.idx ?? 0;
  const handleBack = () => {
    if (historyIndex > 0) {
      navigate(-1);
      return;
    }
    // Opened directly (shared link): go to the unfiltered work index instead.
    navigate("/design", { replace: true });
  };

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

  const keywordLocalized = activeKeyword
    ? pickLocalized(
        lang,
        activeKeyword.tag,
        activeKeyword.cn,
        activeKeyword.hk,
        activeKeyword.tw,
        activeKeyword.jp
      )
    : routeTag ?? "";
  const headingBase = tagView ? activeKeyword?.tag ?? routeTag ?? "" : collectionTitle;
  const headingKo = tagView ? activeKeyword?.ko : collectionTitleKo;
  const headingLocalized = tagView ? keywordLocalized : collectionTitleLocalized;
  // A keyword without a Korean name (or an unknown tag) stays on the title's own line.
  const headingClassName = headingKo ? bilingualLayoutClass(headingBase, headingKo) : undefined;
  const showKeywordTabs = hasCollectionWorks || Boolean(activeKey);

  return (
    <PageTransition>
      <div className="portfolio-shell">
        <main id="main-content" className={`portfolio-page${tagView ? " portfolio-tag-page" : ""}`}>
          <div className="portfolio-page-heading">
            {tagView && (
              <button type="button" className="portfolio-tag-back" onClick={handleBack}>
                <ArrowLeft aria-hidden="true" />
                {localized ? (
                  <span>{t(lang, "collection.back")}</span>
                ) : (
                  <span className="bilingual-inline">
                    <span>Back</span>
                    <span className="project-inline-ko" lang="ko">뒤로</span>
                  </span>
                )}
              </button>
            )}
            <div className="collection-heading-copy">
              <h1 className="portfolio-title project-title-bilingual">
                {localized ? (
                  <span>{headingLocalized}</span>
                ) : (
                  <span className={headingClassName}>
                    {headingBase}
                    {headingKo && (
                      <span className="project-inline-ko" lang="ko">{headingKo}</span>
                    )}
                  </span>
                )}
              </h1>
              {tagView ? (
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

          {showKeywordTabs && (
            <KeywordTabs
              keywords={visibleKeywords}
              activeKey={activeKey}
              onSelect={handleSelectKeyword}
            />
          )}

          {collectionProjects.length > 0 ? (
            <MasonryGrid
              items={collectionProjects}
              getKey={(project) => project.id}
              renderItem={(project, index) => <WorkCard project={project} index={index} />}
            />
          ) : (
            <div className="portfolio-empty">
              {localized ? (
                tagView ? (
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
              ) : tagView ? (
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
