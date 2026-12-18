import { Fragment, type CSSProperties } from "react";
import { useParams, Navigate, Link } from "react-router-dom";
import { FadeIn, FadeInStagger } from "@/components/animations/FadeIn";
import { PageTransition } from "@/components/animations/PageTransition";
import { getAllProjects, getNextProject, getRelatedProjects, loadProjects } from "@/data/projects";
import { useIntersectionObserver } from "@/hooks/useIntersectionObserver";
import { useEffect, useState } from "react";
import { cn, resolveAssetUrl } from "@/lib/utils";
import { Project } from "@/types";
import { ProjectImageFrame } from "@/components/projects/ProjectImageFrame";
import { ImageLightbox, type LightboxImage } from "@/components/projects/ImageLightbox";
import { ArrowUpRight, ZoomIn } from "lucide-react";
import { PortfolioFooter } from "@/components/navigation/PortfolioChrome";
import { getProjectWebsiteUrl, removeProjectWebsiteUrl } from "@/lib/projectWebsite";
import { bilingualLayoutClass } from "@/lib/bilingual";
import { projectExternalLinks } from "@/data/projectLinks";

/**
 * ProjectDetail Page
 * 
 * Editorial detail page for selected portfolio entries.
 */
const ProjectDetail = () => {
  const { slug } = useParams<{ slug: string }>();
  const [projects, setProjects] = useState<Project[]>(getAllProjects());
  const [isLoading, setIsLoading] = useState(true);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    let active = true;

    void loadProjects().then((nextProjects) => {
      if (active) {
        setProjects(nextProjects);
        setIsLoading(false);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  const project = slug ? projects.find((item) => item.slug === slug) : undefined;
  const nextProject = slug ? getNextProject(slug) : null;

  if (!project && isLoading) {
    return (
      <div className="portfolio-shell">
        <main id="main-content" className="portfolio-project">
          <p className="portfolio-muted project-bilingual-line">
            <span>Loading project…</span>
            <span lang="ko">프로젝트를 불러오는 중…</span>
          </p>
        </main>
        <PortfolioFooter />
      </div>
    );
  }

  if (!project) {
    return <Navigate to="/404" replace />;
  }

  const projectWithStaticGalleryGifs = withStaticGalleryGifs(project);
  const media = projectWithStaticGalleryGifs.images ?? [];
  const heroSrc = project.heroImage ? resolveAssetUrl(project.heroImage) : "";
  const lightboxImages: LightboxImage[] = [
    ...(heroSrc ? [{ src: heroSrc, alt: `${project.title} hero image` }] : []),
    ...media
      .filter((image) => image.url)
      .map((image) => ({
        src: resolveAssetUrl(image.url),
        alt: image.alt,
        caption: image.caption,
      })),
  ];
  const openLightbox = (src: string) => {
    const index = lightboxImages.findIndex((image) => image.src === src);
    if (index >= 0) setLightboxIndex(index);
  };
  const externalLinks = projectExternalLinks[project.slug] ?? [];
  const personalWork = project.personalWork?.trim() ?? "";
  const personalWorkKo = project.personalWorkKo?.trim() ?? "";
  const hasPersonalWork = Boolean(personalWork || personalWorkKo);
  const relatedProjects = getRelatedProjects(project);
  const localizedTeam = project.teamKo !== project.team ? project.teamKo : "";
  const localizedTimeline =
    project.timelineKo !== project.timeline ? project.timelineKo : "";
  const teamText = `${project.team} ${project.teamKo ?? ""}`.toLocaleLowerCase();
  const showClientLabel =
    Boolean(project.team) &&
    !/personal\s*(work|freelance|commission)|graduation\s*(work|project)|개인\s*(작업|외주)/.test(teamText) &&
    !/collaboration|협업/.test(teamText);
  const websiteUrl = getProjectWebsiteUrl(project);
  // The top description sits beside the title in the info column, not in the gallery.
  const topDescription = project.topDescription || project.description;
  const topDescriptionKo = project.topDescriptionKo || project.descriptionKo;
  const infoDescription = stripWebsiteUrl(topDescription, websiteUrl);
  const infoDescriptionKo = stripWebsiteUrl(topDescriptionKo, websiteUrl);
  const hasInfoDescription = Boolean(infoDescription || infoDescriptionKo);
  const descriptions = [
    {
      afterImage: project.topDescriptionAfterImage ?? 0,
      description: topDescription,
      descriptionKo: topDescriptionKo,
      showText: false,
    },
    {
      afterImage: project.middleDescriptionAfterImage ?? Math.ceil(media.length / 2),
      description: project.middleDescription,
      descriptionKo: project.middleDescriptionKo,
      showText: true,
    },
    {
      afterImage: project.bottomDescriptionAfterImage ?? media.length,
      description: project.bottomDescription,
      descriptionKo: project.bottomDescriptionKo,
      showText: true,
    },
  ].map((item, index) => ({
    ...item,
    websiteUrl: index === 0 ? websiteUrl : undefined,
    afterImage: Math.max(
      0,
      Math.min(media.length, Number.isInteger(item.afterImage) ? item.afterImage : media.length)
    ),
  }));
  const descriptionsAfter = (imageCount: number) =>
    descriptions
      .filter(({ afterImage, description, descriptionKo, websiteUrl: itemWebsiteUrl, showText }) => {
        if (afterImage !== imageCount) return false;
        // A website-only description (just the URL) belongs to the embedded
        // preview, so it keeps the wrapper but no empty text paragraph.
        const hasText =
          showText &&
          Boolean(
            stripWebsiteUrl(description, itemWebsiteUrl) || stripWebsiteUrl(descriptionKo, itemWebsiteUrl)
          );
        return hasText || Boolean(itemWebsiteUrl);
      })
      .map((item, index) => (
        <FadeIn key={`${imageCount}-${index}`} className="portfolio-gallery-wide">
          {item.showText && (
            <ProjectDescription
              description={item.description}
              descriptionKo={item.descriptionKo}
              websiteUrl={item.websiteUrl}
            />
          )}
          {item.websiteUrl && (
            <ProjectWebsiteEmbed url={item.websiteUrl} title={project.title} />
          )}
        </FadeIn>
      ));
  const breakpoints = [...new Set(descriptions.filter((item) => item.description || item.descriptionKo).map((item) => item.afterImage))].filter((value) => value > 0).sort((x, y) => x - y);
  const segments = [...new Set([...breakpoints, media.length])]
    .filter((end) => end > 0)
    .map((end, index, ends) => {
      const start = index === 0 ? 0 : ends[index - 1];
      return { key: `${start}-${end}`, end, images: media.slice(start, end).filter((image) => image.url) };
    });
  return (
    <PageTransition>
      <div className="portfolio-shell">
        {/* Project Title Section */}
        <main id="main-content" className="portfolio-project">
          <div className={cn("portfolio-project-intro", project.heroImage && "has-hero")}>
            {project.heroImage && (
              <section className="portfolio-project-hero">
                <FadeIn>
                  <ProjectHeroImage
                    project={project}
                    src={heroSrc}
                    onOpen={() => openLightbox(heroSrc)}
                  />
                </FadeIn>
              </section>
            )}
            <div className="portfolio-project-info">
              <FadeIn>
                {project.year && <p className="portfolio-eyebrow">{project.year}</p>}
                <h1 className="portfolio-title project-title-bilingual">
                  <span className={bilingualLayoutClass(project.title, project.titleKo)}>
                    {project.title}
                    {project.titleKo && <span className="project-inline-ko" lang="ko">{project.titleKo}</span>}
                  </span>
                </h1>
                {(project.subtitle || project.subtitleKo) && (
                  <p className="portfolio-lede project-bilingual-line">
                    <span className={bilingualLayoutClass(project.subtitle, project.subtitleKo)}>
                      {project.subtitle && <span>{project.subtitle}</span>}
                      {project.subtitleKo && <span className="project-inline-ko" lang="ko">{project.subtitleKo}</span>}
                    </span>
                  </p>
                )}
                {[project.team, personalWork, personalWorkKo, project.timeline].some(Boolean) && (
                  <p className="portfolio-project-top-meta project-bilingual-line">
                    {(hasPersonalWork || project.team || localizedTeam) && (
                      <span className={`project-bilingual-pair ${bilingualLayoutClass(
                        hasPersonalWork ? personalWork : project.team,
                        hasPersonalWork ? personalWorkKo : localizedTeam
                      )}`}>
                        {hasPersonalWork ? (
                          <>
                            {personalWork && <span>{personalWork}</span>}
                            {personalWorkKo && <span className="project-inline-ko" lang="ko">{personalWorkKo}</span>}
                          </>
                        ) : (
                          <>
                            {project.team && (
                              <span>{showClientLabel ? `Client: ${project.team}` : project.team}</span>
                            )}
                            {localizedTeam && (
                              <span className="project-inline-ko" lang="ko">
                                {showClientLabel ? `클라이언트: ${localizedTeam}` : localizedTeam}
                              </span>
                            )}
                          </>
                        )}
                      </span>
                    )}
                    {(project.timeline || localizedTimeline) && (
                      <span className={`project-bilingual-pair ${bilingualLayoutClass(
                        project.timeline,
                        localizedTimeline
                      )}`}>
                        {project.timeline && <span>{project.timeline}</span>}
                        {localizedTimeline && (
                          <span className="project-inline-ko" lang="ko">{localizedTimeline}</span>
                        )}
                      </span>
                    )}
                  </p>
                )}
                {externalLinks.length > 0 && (
                  <div className="portfolio-project-outlinks">
                    {externalLinks.map((link) => (
                      <a
                        key={link.href}
                        className="portfolio-project-outlink"
                        href={link.href}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <span className="bilingual-inline">
                          <span>{link.label}</span>
                          <span className="project-inline-ko" lang="ko">{link.labelKo}</span>
                        </span>
                        <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
                      </a>
                    ))}
                  </div>
                )}
                {project.externalUrl && (
                  <a className="portfolio-project-link" href={project.externalUrl} target="_blank" rel="noreferrer">
                    <span className="project-action-label bilingual-inline">
                      <span>Open original</span>
                      <span className="project-inline-ko" lang="ko">원본 보기</span>
                    </span>
                    <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
                  </a>
                )}
                {Boolean(project.medium?.length || project.mediumKo?.length) && (
                  <p className="portfolio-project-medium project-bilingual-line">
                    <span className={bilingualLayoutClass(project.medium?.join(" · "), project.mediumKo?.join(" · "))}>
                      {project.medium && project.medium.length > 0 && <span>{project.medium.join(" · ")}</span>}
                      {project.mediumKo?.length ? (
                        <span className="project-inline-ko" lang="ko">{project.mediumKo.join(" · ")}</span>
                      ) : null}
                    </span>
                  </p>
                )}
                {(project.role || project.roleKo) && (
                  <h2 className="portfolio-project-role project-bilingual-line">
                    <span className={bilingualLayoutClass(project.role?.split(",")[0], project.roleKo)}>
                      {project.role && <span>{project.role.split(",")[0]}</span>}
                      {project.roleKo && <span className="project-inline-ko" lang="ko">{project.roleKo}</span>}
                    </span>
                  </h2>
                )}
                {!!project.tags?.length && (
                  <ul className="portfolio-project-tags" aria-label="Project tags">
                    {project.tags.map((tag, index) => (
                      <li key={`${tag}-${index}`}>
                        <Link className="portfolio-project-tag" to={`/tags/${encodeURIComponent(tag)}`}>
                          <span>{tag}</span>
                          {project.tagsKo?.[index] && (
                            <span lang="ko">{project.tagsKo[index]}</span>
                          )}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
                {hasInfoDescription && (
                  <p className="portfolio-project-description portfolio-project-info-description">
                    <span className={bilingualLayoutClass(infoDescription, infoDescriptionKo)}>
                      {infoDescription && <span>{infoDescription}</span>}
                      {infoDescriptionKo && (
                        <span className="project-inline-ko" lang="ko">{infoDescriptionKo}</span>
                      )}
                    </span>
                  </p>
                )}
              </FadeIn>
            </div>
          </div>

        {/* Additional project images */}
        <section className="portfolio-project-gallery">
          <FadeInStagger staggerDelay={0.15}>
            <div className="portfolio-project-gallery">
              {descriptionsAfter(0)}
              {segments.map((segment) => (
                <Fragment key={segment.key}>
                  {splitGalleryRows(segment.images).map((row, rowIndex) =>
                    row.type === "wide" ? (
                      <FadeIn key={`${row.images[0].id}-${rowIndex}`} className="portfolio-gallery-wide-image">
                        <ProjectImage
                          src={row.images[0].url}
                          alt={row.images[0].alt}
                          caption={row.images[0].caption}
                          aspectRatio={row.images[0].aspectRatio}
                          onOpen={() => openLightbox(resolveAssetUrl(row.images[0].url))}
                        />
                      </FadeIn>
                    ) : (
                      <div
                        className="portfolio-gallery-row"
                        key={`row-${row.images[0].id}`}
                        style={galleryRowColumns(row.images)}
                      >
                        {row.images.map((image) => (
                          <FadeIn key={image.id} className="portfolio-gallery-item">
                            <ProjectImage
                              src={image.url}
                              alt={image.alt}
                              caption={image.caption}
                              aspectRatio={image.aspectRatio}
                              onOpen={() => openLightbox(resolveAssetUrl(image.url))}
                            />
                          </FadeIn>
                        ))}
                      </div>
                    )
                  )}
                  {descriptionsAfter(segment.end)}
                </Fragment>
              ))}
            </div>
          </FadeInStagger>
        </section>

        {/* Next Project Navigation */}
        <section className="portfolio-project-next">
          <FadeIn>
            {nextProject ? (
              <Link to={`/projects/${nextProject.slug}`}>
                <span className={`project-next-label ${bilingualLayoutClass("Next work", "다음 작업")}`}>
                  <span>Next work</span>
                  <span lang="ko">다음 작업</span>
                </span>
                <span className={`project-next-title ${bilingualLayoutClass(nextProject.title, nextProject.titleKo)}`}>
                  <span>{nextProject.title}</span>
                  {nextProject.titleKo && (
                    <span className="project-inline-ko" lang="ko">{nextProject.titleKo}</span>
                  )}
                </span>
              </Link>
            ) : (
              <Link to="/design">
                <span className="project-next-label bilingual-stacked">
                  <span>Back to work</span>
                  <span lang="ko">작업으로 돌아가기</span>
                </span>
              </Link>
            )}
            <Link to="/design">
              <span className={`project-next-label ${bilingualLayoutClass("All work", "전체 작업")}`}>
                <span>All work</span>
                <span lang="ko">전체 작업</span>
              </span>
            </Link>
          </FadeIn>
        </section>
        {relatedProjects.length > 0 && (
          <section className="portfolio-related-work">
            <FadeIn>
              <h2 className="project-bilingual-line">
                <span className={`project-next-title ${bilingualLayoutClass("Related work", "관련 작업")}`}>
                  <span>Related work</span>
                  <span className="project-inline-ko" lang="ko">관련 작업</span>
                </span>
              </h2>
              <div className="portfolio-related-grid">
                {relatedProjects.map((relatedProject) => (
                  <Link
                    className="portfolio-related-card"
                    key={relatedProject.id}
                    to={`/projects/${relatedProject.slug}`}
                  >
                    {(relatedProject.heroThumbnail || relatedProject.heroImage) && (
                      <div className="portfolio-related-image">
                        <ProjectImageFrame
                          src={resolveAssetUrl(relatedProject.heroThumbnail || relatedProject.heroImage)}
                          alt={relatedProject.title}
                        />
                      </div>
                    )}
                    <span className={`project-bilingual-line ${bilingualLayoutClass(relatedProject.title, relatedProject.titleKo)}`}>
                      <span>{relatedProject.title}</span>
                      {relatedProject.titleKo && <span className="project-inline-ko" lang="ko">{relatedProject.titleKo}</span>}
                    </span>
                  </Link>
                ))}
              </div>
            </FadeIn>
          </section>
        )}
        </main>

        <PortfolioFooter />
        {lightboxIndex !== null && lightboxImages.length > 0 && (
          <ImageLightbox
            images={lightboxImages}
            index={Math.min(lightboxIndex, lightboxImages.length - 1)}
            onIndexChange={setLightboxIndex}
            onClose={() => setLightboxIndex(null)}
            title={project.title}
          />
        )}
      </div>
    </PageTransition>
  );
};

type GalleryImage = NonNullable<Project["images"]>[number];

/** Panels wider than this become a full-width banner instead of a grid tile. */
const WIDE_IMAGE_RATIO = 2.4;

/**
 * Groups the gallery into full-width banners and rows of at most two images, so
 * the grid is built from whole rows rather than from two independent stacks.
 */
const splitGalleryRows = (images: Project["images"]) => {
  const rows: Array<{ type: "row"; images: GalleryImage[] } | { type: "wide"; images: GalleryImage[] }> = [];
  let rowImages: GalleryImage[] = [];

  const flushRow = () => {
    while (rowImages.length) {
      rows.push({ type: "row", images: rowImages.slice(0, 2) });
      rowImages = rowImages.slice(2);
    }
  };

  (images ?? []).forEach((image) => {
    if ((image.aspectRatio ?? 1.5) >= WIDE_IMAGE_RATIO) {
      flushRow();
      rows.push({ type: "wide", images: [image] });
    } else {
      rowImages.push(image);
    }
  });

  flushRow();
  return rows;
};

/**
 * Column widths for one gallery row. Sizing the columns by the images' own
 * aspect ratios gives both pictures the same height, so rows line up while each
 * image keeps its full, uncropped proportions. A row with a single image keeps
 * one column's width so it stays in scale with the rest of the grid.
 */
const galleryRowColumns = (images: GalleryImage[]) => {
  if (images.length < 2) {
    return { "--gallery-columns": "minmax(0, 1fr) minmax(0, 1fr)" } as CSSProperties;
  }

  const ratios = images.map((image) => {
    const ratio = image.aspectRatio ?? 1.5;
    return Math.min(Math.max(ratio, 0.5), WIDE_IMAGE_RATIO);
  });

  return {
    "--gallery-columns": ratios.map((ratio) => `minmax(0, ${ratio}fr)`).join(" "),
  } as CSSProperties;
};

const stripWebsiteUrl = (text: string | undefined, websiteUrl?: string) =>
  text ? removeProjectWebsiteUrl(text, websiteUrl).trim() : "";

const ProjectDescription = ({
  description,
  descriptionKo,
  websiteUrl,
}: {
  description?: string;
  descriptionKo?: string;
  websiteUrl?: string;
}) => {
  const english = stripWebsiteUrl(description, websiteUrl);
  const korean = stripWebsiteUrl(descriptionKo, websiteUrl);

  if (!english && !korean) return null;

  return (
    <div className="portfolio-project-gallery-description">
      <p className="portfolio-project-description">
        <span className={bilingualLayoutClass(english, korean)}>
          {english && <span>{english}</span>}
          {korean && <span className="project-inline-ko" lang="ko">{korean}</span>}
        </span>
      </p>
    </div>
  );
};

const ProjectWebsiteEmbed = ({ url, title }: { url: string; title: string }) => {
  const targetUrl = new URL(url);
  const appBasePath = new URL(import.meta.env.BASE_URL, window.location.origin).pathname;
  const isPortfolioPage =
    targetUrl.origin === window.location.origin &&
    (appBasePath === "/" || targetUrl.pathname.startsWith(appBasePath));

  return (
    <div className="portfolio-project-website">
      {!isPortfolioPage && (
        <iframe
          src={url}
          title={`${title} website preview`}
          loading="lazy"
          referrerPolicy="no-referrer"
          sandbox="allow-forms allow-popups allow-scripts allow-same-origin"
        />
      )}
      <a href={url} target="_blank" rel="noreferrer">
        Open website in a new tab
      </a>
    </div>
  );
};

const isAnimatedGif = (image: { url: string; alt: string; isAnimatedGif?: boolean }) =>
  image.isAnimatedGif ??
  [image.alt, image.url].some((source) => /\.gif(?:$|[?#])/i.test(source));

const withStaticGalleryGifs = (project: Project): Project => ({
  ...project,
  images: (project.images ?? []).map((image) =>
    isAnimatedGif(image)
      ? { ...image, url: image.thumbnailUrl && image.thumbnailUrl !== image.url ? image.thumbnailUrl : "" }
      : image
  ),
});

const ProjectHeroImage = ({
  project,
  src,
  onOpen,
}: {
  project: Project;
  src: string;
  onOpen: () => void;
}) => {
  const [aspectRatio, setAspectRatio] = useState(16 / 9);

  return (
    <div className="project-hero-image" style={{ aspectRatio, "--hero-ratio": aspectRatio } as CSSProperties}>
      <button
        type="button"
        className="project-image-open"
        onClick={onOpen}
        aria-label={`Open ${project.title} hero image larger`}
      >
        <ProjectImageFrame
          src={src}
          alt={`${project.title} hero image`}
          fillBackground={false}
          onDimensionsLoad={({ width, height }) => {
            if (width > 0 && height > 0) setAspectRatio(width / height);
          }}
        />
        <span className="project-image-zoom" aria-hidden="true">
          <ZoomIn />
        </span>
      </button>
    </div>
  );
};

/**
 * Project image with a full-image fit and lazy loading.
 */
interface ProjectImageProps {
  src: string;
  alt: string;
  caption?: string;
  aspectRatio?: number;
  onOpen?: () => void;
}

const ProjectImage = ({ src, alt, caption, aspectRatio, onOpen }: ProjectImageProps) => {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageAspectRatio, setImageAspectRatio] = useState(aspectRatio || 16 / 9);
  const [ref, isIntersecting] = useIntersectionObserver({
    rootMargin: "150px",
    threshold: 0.1,
  });

  return (
    <figure>
      <div>
        <button
          type="button"
          className="project-image-open"
          onClick={onOpen}
          aria-label={`Open image larger: ${alt}`}
          disabled={!onOpen}
        >
          <div ref={ref} style={{ aspectRatio: imageAspectRatio }}>
            {isIntersecting && src ? (
              <ProjectImageFrame
                src={resolveAssetUrl(src)}
                alt={alt}
                loading="lazy"
                fillBackground={false}
                onLoad={() => setImageLoaded(true)}
                onDimensionsLoad={({ width, height }) => {
                  if (width > 0 && height > 0) setImageAspectRatio(width / height);
                }}
                imageClassName={cn(
                  "transition-all duration-500",
                  imageLoaded ? "opacity-100" : "opacity-0 blur-sm"
                )}
              />
            ) : null}
          </div>
          <span className="project-image-zoom" aria-hidden="true">
            <ZoomIn />
          </span>
        </button>
      </div>
      {caption && (
        <figcaption>
          {caption}
        </figcaption>
      )}
    </figure>
  );
};

export default ProjectDetail;
