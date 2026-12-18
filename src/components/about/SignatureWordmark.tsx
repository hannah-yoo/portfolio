import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import {
  SIGNATURE_STROKE_WIDTH,
  SIGNATURE_STROKES,
  SIGNATURE_VIEWBOX,
} from "@/data/signaturePaths";

type Phase = "complete" | "armed" | "drawing";

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The handwritten "Hannah Yoo" signature at the foot of the About page.
 *
 * Each pen stroke is an SVG path with `pathLength={1}`, so a single dash can
 * reveal it exactly from start to end. The first time the signature scrolls
 * into view it writes itself stroke by stroke; with reduced motion, or when
 * IntersectionObserver is unavailable, it is simply shown finished.
 */
export const SignatureWordmark = () => {
  const ref = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<Phase>(() =>
    prefersReducedMotion() ? "complete" : "armed"
  );

  useEffect(() => {
    if (phase !== "armed") return;
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setPhase("complete");
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setPhase("drawing");
          observer.disconnect();
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -48px 0px" }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [phase]);

  return (
    <div
      ref={ref}
      className="portfolio-wordmark signature-wordmark"
      data-phase={phase}
      aria-hidden="true"
    >
      <svg
        viewBox={SIGNATURE_VIEWBOX}
        fill="none"
        preserveAspectRatio="xMidYMid meet"
        focusable="false"
      >
        {SIGNATURE_STROKES.map((stroke, index) => (
          <path
            key={index}
            d={stroke.d}
            pathLength={1}
            strokeWidth={SIGNATURE_STROKE_WIDTH}
            strokeLinecap="round"
            strokeLinejoin="round"
            style={
              {
                "--sig-delay": `${stroke.delay}ms`,
                "--sig-dur": `${stroke.duration}ms`,
              } as CSSProperties
            }
          />
        ))}
      </svg>
    </div>
  );
};
