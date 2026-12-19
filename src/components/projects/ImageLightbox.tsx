import { useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";
import { t } from "@/i18n/strings";

export interface LightboxImage {
  src: string;
  alt: string;
  caption?: string;
}

interface ImageLightboxProps {
  images: LightboxImage[];
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
  title: string;
}

const ZOOM_SCALE = 2.6;

interface GestureState {
  pointerId: number;
  startX: number;
  startY: number;
  startPanX: number;
  startPanY: number;
  moved: boolean;
  onImage: boolean;
}

/**
 * Full-screen image viewer for inspecting project photos at their original
 * detail: zoom toggles (button, double-click, or tap/double-tap on the image),
 * drag to pan while zoomed, swipe or arrow keys to move through the project's
 * images, and Esc / close button / backdrop click to dismiss.
 */
export const ImageLightbox = ({
  images,
  index,
  onIndexChange,
  onClose,
  title,
}: ImageLightboxProps) => {
  const [zoomed, setZoomed] = useState(false);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [origin, setOrigin] = useState({ x: 50, y: 50 });
  const [dragging, setDragging] = useState(false);
  const { lang, localized } = useLanguage();

  const dialogRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const gestureRef = useRef<GestureState | null>(null);
  const boundsRef = useRef<{ maxX: number; maxY: number }>({ maxX: 0, maxY: 0 });
  const lastTapRef = useRef<{ time: number; x: number; y: number }>({ time: 0, x: 0, y: 0 });

  const image = images[index];
  const hasMultiple = images.length > 1;

  const resetZoom = () => {
    setZoomed(false);
    setPan({ x: 0, y: 0 });
    setOrigin({ x: 50, y: 50 });
    boundsRef.current = { maxX: 0, maxY: 0 };
  };

  const go = (delta: number) => {
    if (!hasMultiple) return;
    onIndexChange((index + delta + images.length) % images.length);
  };

  const zoomAt = (clientX: number, clientY: number) => {
    if (zoomed) {
      resetZoom();
      return;
    }
    const img = imageRef.current;
    const stage = stageRef.current;
    if (!img || !stage) return;

    const rect = img.getBoundingClientRect();
    const stageRect = stage.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const ox = Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100));
    const oy = Math.min(100, Math.max(0, ((clientY - rect.top) / rect.height) * 100));
    const stageCenterX = stageRect.left + stageRect.width / 2;
    const stageCenterY = stageRect.top + stageRect.height / 2;
    // Scale about the tapped point, then slide that point to the stage center.
    boundsRef.current = {
      maxX: Math.max(0, (rect.width * (ZOOM_SCALE - 1)) / 2 + 80),
      maxY: Math.max(0, (rect.height * (ZOOM_SCALE - 1)) / 2 + 80),
    };
    setOrigin({ x: ox, y: oy });
    setPan({ x: stageCenterX - clientX, y: stageCenterY - clientY });
    setZoomed(true);
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const target = event.target as HTMLElement;
    const onImage = Boolean(target.closest("[data-lightbox-image]"));
    gestureRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startPanX: pan.x,
      startPanY: pan.y,
      moved: false,
      onImage,
    };
    // Capture for the whole gesture so a drag or swipe that ends over the
    // arrows or the toolbar still resolves on the stage.
    event.currentTarget.setPointerCapture(event.pointerId);
    if (zoomed) setDragging(true);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const gesture = gestureRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId) return;
    const dx = event.clientX - gesture.startX;
    const dy = event.clientY - gesture.startY;
    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) gesture.moved = true;

    if (zoomed) {
      const { maxX, maxY } = boundsRef.current;
      const nextX = Math.min(maxX, Math.max(-maxX, gesture.startPanX + dx));
      const nextY = Math.min(maxY, Math.max(-maxY, gesture.startPanY + dy));
      setPan({ x: nextX, y: nextY });
    }
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const gesture = gestureRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId) return;
    gestureRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (zoomed) setDragging(false);

    const dx = event.clientX - gesture.startX;
    const dy = event.clientY - gesture.startY;

    if (gesture.moved) {
      if (!zoomed && Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) {
        go(dx < 0 ? 1 : -1);
      }
      return;
    }

    if (!gesture.onImage) {
      onClose();
      return;
    }

    const now = performance.now();
    const last = lastTapRef.current;
    const isDoubleTap =
      now - last.time < 320 && Math.hypot(event.clientX - last.x, event.clientY - last.y) < 32;
    lastTapRef.current = isDoubleTap
      ? { time: 0, x: 0, y: 0 }
      : { time: now, x: event.clientX, y: event.clientY };

    // Single tap zooms toward the tapped detail; a double tap zooms back out.
    if (zoomed) {
      if (isDoubleTap) resetZoom();
    } else {
      zoomAt(event.clientX, event.clientY);
    }
  };

  const handlePointerCancel = (event: ReactPointerEvent<HTMLDivElement>) => {
    gestureRef.current = null;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  // Reset the view whenever another image comes up.
  useEffect(() => {
    setZoomed(false);
    setPan({ x: 0, y: 0 });
    setOrigin({ x: 50, y: 50 });
    boundsRef.current = { maxX: 0, maxY: 0 };
    lastTapRef.current = { time: 0, x: 0, y: 0 };
  }, [index]);

  // Lock the page behind the viewer and restore focus when it closes.
  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousBodyOverflow = document.body.style.overflow;
    const previousRootOverflow = document.documentElement.style.overflow;
    // Both the root scroller and body must be locked so the page behind the
    // viewer (and its scrollbar) stays put on desktop and mobile.
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus({ preventScroll: true });

    return () => {
      document.documentElement.style.overflow = previousRootOverflow;
      document.body.style.overflow = previousBodyOverflow;
      previousFocus?.focus?.({ preventScroll: true });
    };
  }, []);

  // Keyboard: Esc closes, arrows browse, +/-/0 zoom, Tab stays inside the dialog.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        go(1);
        return;
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        go(-1);
        return;
      }
      if (event.key === "+" || event.key === "=") {
        event.preventDefault();
        if (!zoomed && imageRef.current) {
          const rect = imageRef.current.getBoundingClientRect();
          zoomAt(rect.left + rect.width / 2, rect.top + rect.height / 2);
        }
        return;
      }
      if (event.key === "-" || event.key === "_") {
        event.preventDefault();
        if (zoomed) resetZoom();
        return;
      }
      if (event.key === "Tab") {
        const dialog = dialogRef.current;
        if (!dialog) return;
        const focusable = Array.from(
          dialog.querySelectorAll<HTMLElement>("button:not([disabled])")
        ).filter((element) => element.offsetParent !== null);
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  if (!image) return null;

  const counter = `${String(index + 1).padStart(2, "0")} / ${String(images.length).padStart(2, "0")}`;

  return createPortal(
    <div
      ref={dialogRef}
      className="lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={localized ? `${title} — ${t(lang, "project.viewer")}` : `${title} — image viewer`}
    >
      <div className="lightbox-bar">
        <span className="lightbox-counter" aria-live="polite">{counter}</span>
        <div className="lightbox-actions">
          <button
            type="button"
            className="lightbox-button"
            onClick={() => {
              const img = imageRef.current;
              if (!img) return;
              if (zoomed) {
                resetZoom();
              } else {
                const rect = img.getBoundingClientRect();
                zoomAt(rect.left + rect.width / 2, rect.top + rect.height / 2);
              }
            }}
            aria-pressed={zoomed}
            aria-label={
              localized
                ? zoomed
                  ? t(lang, "project.zoomOut")
                  : t(lang, "project.zoomInDetail")
                : zoomed
                  ? "Zoom out"
                  : "Zoom in on original detail"
            }
          >
            {zoomed ? <ZoomOut aria-hidden="true" /> : <ZoomIn aria-hidden="true" />}
            <span>{localized ? (zoomed ? t(lang, "project.fit") : t(lang, "project.zoom")) : zoomed ? "Fit" : "Zoom"}</span>
          </button>
          <button
            ref={closeButtonRef}
            type="button"
            className="lightbox-button"
            onClick={onClose}
            aria-label={localized ? t(lang, "project.closeViewer") : "Close image viewer"}
          >
            <X aria-hidden="true" />
            <span>{localized ? t(lang, "project.close") : "Close"}</span>
          </button>
        </div>
      </div>

      <div
        ref={stageRef}
        className={`lightbox-stage${zoomed ? " is-zoomed" : ""}${dragging ? " is-dragging" : ""}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
      >
        <img
          ref={imageRef}
          data-lightbox-image
          className="lightbox-image"
          src={image.src}
          alt={image.alt}
          draggable={false}
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoomed ? ZOOM_SCALE : 1})`,
            transformOrigin: `${origin.x}% ${origin.y}%`,
            transition: dragging ? "none" : undefined,
          }}
        />
      </div>

      {hasMultiple && (
        <>
          <button
            type="button"
            className="lightbox-nav lightbox-nav-prev"
            onClick={() => go(-1)}
            aria-label={localized ? t(lang, "project.prevImage") : "Previous image"}
          >
            <ChevronLeft aria-hidden="true" />
          </button>
          <button
            type="button"
            className="lightbox-nav lightbox-nav-next"
            onClick={() => go(1)}
            aria-label={localized ? t(lang, "project.nextImage") : "Next image"}
          >
            <ChevronRight aria-hidden="true" />
          </button>
        </>
      )}

      {image.caption && <p className="lightbox-caption">{image.caption}</p>}
    </div>,
    document.body
  );
};
