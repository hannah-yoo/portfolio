import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Link, useParams } from "react-router-dom";
import { PageTransition } from "@/components/animations/PageTransition";
import { PortfolioFooter } from "@/components/navigation/PortfolioChrome";
import { ProjectImageFrame } from "@/components/projects/ProjectImageFrame";
import { getAllProjects, loadProjects } from "@/data/projects";
import { Project } from "@/types";
import { resolveAssetUrl } from "@/lib/utils";
import { getCollections } from "@/data/projects";
import { getProjectWebsiteUrl } from "@/lib/projectWebsite";
import { bilingualLayoutClass } from "@/lib/bilingual";

type CollectionKind = "design" | "fine-arts" | "photography-video";

interface CollectionProps {
  kind?: CollectionKind;
}

const WorkCard = ({ project, index }: { project: Project; index: number }) => {
  const [imageAspectRatio, setImageAspectRatio] = useState(1.5);
  const prefersReducedMotion = useReducedMotion();
  const websiteUrl = getProjectWebsiteUrl(project);

  return (
    <motion.div
      className="work-card-shell"
      layout={!prefersReducedMotion}
      initial={prefersReducedMotion ? false : "hidden"}
      whileInView={prefersReducedMotion ? undefined : "visible"}
      variants={prefersReducedMotion ? undefined : { hidden: {}, visible: {} }}
      exit={prefersReducedMotion ? undefined : { opacity: 0, y: 12 }}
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
            <div className="work-image" style={{ aspectRatio: imageAspectRatio }}>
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
                  onDimensionsLoad={({ width, height }) => {
                    if (width > 0 && height > 0) setImageAspectRatio(width / height);
                  }}
                />
              )}
            </div>
          )}
          <div className="work-card-caption">
            <div>
              <h2 className="project-bilingual-line">
                <span className={bilingualLayoutClass(project.title, project.titleKo)}>
                  <span>{project.title}</span>
                  {project.titleKo && <span className="project-inline-ko" lang="ko">{project.titleKo}</span>}
                </span>
              </h2>
              {(project.subtitle || project.subtitleKo) && (
                <p className="project-bilingual-line">
                  <span className={bilingualLayoutClass(project.subtitle, project.subtitleKo)}>
                    {project.subtitle && <span>{project.subtitle}</span>}
                    {project.subtitleKo && <span className="project-inline-ko" lang="ko">{project.subtitleKo}</span>}
                  </span>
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
  const [tagColumnCount, setTagColumnCount] = useState(() =>
    window.innerWidth >= 1100 ? 3 : window.innerWidth >= 701 ? 2 : 1
  );
  const prefersReducedMotion = useReducedMotion();
  const details = kind ? getCollections().find((collection) => collection.category === kind) : undefined;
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
          return index >= 0 ? project.tagsKo?.[index] : undefined;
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

  useEffect(() => {
    const updateTagColumnCount = () => {
      setTagColumnCount(window.innerWidth >= 1100 ? 3 : window.innerWidth >= 701 ? 2 : 1);
    };

    window.addEventListener("resize", updateTagColumnCount);
    return () => window.removeEventListener("resize", updateTagColumnCount);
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
  const tagColumns = useMemo(() => {
    const columns = Array.from({ length: tagColumnCount }, () => [] as Project[]);
    collectionProjects.forEach((project, index) => {
      columns[index % tagColumnCount].push(project);
    });
    return columns;
  }, [collectionProjects, tagColumnCount]);
  return (
    <PageTransition>
      <div className="portfolio-shell">
        <main id="main-content" className={`portfolio-page${tag ? " portfolio-tag-page" : ""}`}>
          <div className="portfolio-page-heading">
            <div className="collection-heading-copy">
              <h1 className="portfolio-title project-title-bilingual">
                <span className={bilingualLayoutClass(tag ?? details?.title, tag ? localizedTag : details?.titleKo)}>
                  {tag ?? details?.title}
                  {(tag ? localizedTag : details?.titleKo) && (
                    <span className="project-inline-ko" lang="ko">{tag ? localizedTag : details?.titleKo}</span>
                  )}
                </span>
              </h1>
              {tag ? (
                <div className="collection-description">
                  <p className="collection-description-en">Projects tagged with</p>
                  <p className="collection-description-ko" lang="ko">이 태그가 포함된 작업</p>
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
            <div className={`work-grid${tag ? ` tag-work-grid tag-work-grid-${tagColumnCount}` : ""}`}>
              {tag ? (
                tagColumns.map((column, columnIndex) => (
                  <div className="tag-work-column" key={columnIndex}>
                    <AnimatePresence>
                      {column.map((project, index) => (
                        <WorkCard key={project.id} project={project} index={index} />
                      ))}
                    </AnimatePresence>
                  </div>
                ))
              ) : (
                <AnimatePresence>
                  {collectionProjects.map((project, index) => (
                    <WorkCard key={project.id} project={project} index={index} />
                  ))}
                </AnimatePresence>
              )}
            </div>
          ) : (
            <div className="portfolio-empty">
              <h2 className="project-bilingual-line">
                <span>No entries yet</span>
                <span className="project-inline-ko" lang="ko">아직 등록된 작업이 없습니다</span>
              </h2>
              {tag ? (
                <p>No projects use this tag yet.</p>
              ) : (
                <>
                  <p>
                    Add records to the Airtable <code>collections</code> table and set Category to{" "}
                    <code>{kind}</code>.
                  </p>
                  <p lang="ko">Airtable의 <code>collections</code> 테이블에 항목을 추가하고 Category를 설정하세요.</p>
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
