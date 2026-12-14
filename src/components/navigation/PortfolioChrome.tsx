import { useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { designer } from "@/data/designer";

const navigation = [
  { label: "About", to: "/" },
  { label: "Design", to: "/design" },
  { label: "Fine Arts", to: "/fine-arts" },
];

export const PortfolioHeader = () => {
  const { pathname } = useLocation();
  const activePath = pathname === "/about" || pathname === "/cv" ? "/" : pathname;
  const prefersReducedMotion = useReducedMotion();
  const activeIndex = navigation.findIndex(({ to }) => to === activePath);
  const centerIndex = activeIndex >= 0 ? activeIndex : 1;
  const navRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const activeLinkRef = useRef<HTMLAnchorElement>(null);
  const [offset, setOffset] = useState(0);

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
      setOffset(currentOffset + delta);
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
  }, [activePath]);

  const renderLink = (
    { label, to }: (typeof navigation)[number],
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
      <span className="portfolio-nav-label">{label}</span>
    </Link>
  );

  return (
    <header className="portfolio-header">
      <div className="portfolio-ruler" aria-hidden="true" />
      <nav ref={navRef} className="portfolio-nav" aria-label="Primary navigation">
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
            {navigation.map((item, index) =>
              renderLink(item, index === activeIndex, index === centerIndex)
            )}
          </motion.div>
        </LayoutGroup>
      </nav>
    </header>
  );
};

export const PortfolioFooter = () => (
  <footer className="portfolio-footer">
    <span>© {new Date().getFullYear()} {designer.name}</span>
    <nav aria-label="Social links">
      <a href={`mailto:${designer.email}`}>{designer.email}</a>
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
