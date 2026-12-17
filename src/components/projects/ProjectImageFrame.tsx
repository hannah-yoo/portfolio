import { cn } from "@/lib/utils";

interface ImageDimensions {
  width: number;
  height: number;
}

interface ProjectImageFrameProps {
  src: string;
  alt: string;
  className?: string;
  imageClassName?: string;
  onLoad?: () => void;
  onDimensionsLoad?: (dimensions: ImageDimensions) => void;
  loading?: "lazy" | "eager";
  fillBackground?: boolean;
  /** "contain" fills a frame it is given and pads it with a blurred copy of the
   * image. "natural" keeps the artwork's own aspect ratio and frames nothing. */
  fit?: "contain" | "natural";
}

/**
 * Keeps the source artwork fully visible while using a blurred version to fill
 * the frame around images with a different aspect ratio.
 */
export const ProjectImageFrame = ({
  src,
  alt,
  className,
  imageClassName,
  onLoad,
  onDimensionsLoad,
  loading,
  fillBackground = true,
  fit = "contain",
}: ProjectImageFrameProps) => {
  const natural = fit === "natural";

  return (
    <div
      className={cn(
        "protected-portfolio-image relative isolate overflow-hidden",
        natural ? "w-full" : "h-full w-full",
        fillBackground && !natural && "bg-neutral-100",
        className
      )}
      onContextMenu={(event) => event.preventDefault()}
      onDragStart={(event) => event.preventDefault()}
    >
      {fillBackground && !natural && (
        <img
          src={src}
          alt=""
          aria-hidden="true"
          draggable={false}
          className="absolute inset-0 h-full w-full scale-110 object-cover opacity-30 blur-xl"
        />
      )}
      <img
        src={src}
        alt={alt}
        loading={loading}
        draggable={false}
        onLoad={(event) => {
          onLoad?.();
          onDimensionsLoad?.({
            width: event.currentTarget.naturalWidth,
            height: event.currentTarget.naturalHeight,
          });
        }}
        className={cn(
          "relative z-10 w-full",
          natural ? "block h-auto" : "h-full object-contain",
          imageClassName
        )}
      />
    </div>
  );
};
