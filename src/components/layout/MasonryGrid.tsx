import { CSSProperties, ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";

const COLUMN_GAP = 24;
const ITEM_GAP = 40;
const ITEM_GAP_PHONE = 32;

const getColumnCount = (width: number) => (width >= 1100 ? 3 : width >= 701 ? 2 : 1);

interface MasonryGridProps<T> {
  items: T[];
  getKey: (item: T) => string;
  renderItem: (item: T, index: number) => ReactNode;
  className?: string;
}

interface MasonryPlacement {
  height: number;
  positions: { x: number; y: number }[];
}

/**
 * A Pinterest-style masonry: every card keeps its own height (no shared frame)
 * and each card goes to the shortest column at the moment it is placed, so the
 * columns end up level while the reading order stays left to right.
 *
 * Cards are absolutely positioned and moved with a transform, so nothing is
 * re-mounted when the layout is recalculated: images keep loading in place and
 * a late image load just nudges the cards below it.
 */
export const MasonryGrid = <T,>({ items, getKey, renderItem, className }: MasonryGridProps<T>) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const transitionsOn = useRef(false);
  const [columnCount, setColumnCount] = useState(() =>
    getColumnCount(typeof window === "undefined" ? 1280 : window.innerWidth)
  );
  const [revision, setRevision] = useState(0);
  const [animatePositions, setAnimatePositions] = useState(false);
  const [placement, setPlacement] = useState<MasonryPlacement>({ height: 0, positions: [] });

  const itemGap = columnCount === 1 ? ITEM_GAP_PHONE : ITEM_GAP;

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth;
    if (width <= 0) return;

    const columnWidth = (width - (columnCount - 1) * COLUMN_GAP) / columnCount;
    const elements = Array.from(container.children) as HTMLElement[];
    const totals = new Array<number>(columnCount).fill(0);

    const positions = elements.map((element) => {
      const height = element.getBoundingClientRect().height;
      let column = 0;
      for (let index = 1; index < columnCount; index += 1) {
        if (totals[index] < totals[column] - 0.5) column = index;
      }
      const position = { x: column * (columnWidth + COLUMN_GAP), y: totals[column] };
      totals[column] += height + itemGap;
      return position;
    });

    const height = Math.max(0, ...totals.map((total) => total - itemGap));

    setPlacement((current) => {
      const unchanged =
        Math.abs(current.height - height) < 0.6 &&
        current.positions.length === positions.length &&
        positions.every(
          (position, index) =>
            Math.abs(position.x - current.positions[index].x) < 0.6 &&
            Math.abs(position.y - current.positions[index].y) < 0.6
        );
      return unchanged ? current : { height, positions };
    });

    if (!transitionsOn.current) {
      transitionsOn.current = true;
      requestAnimationFrame(() => setAnimatePositions(true));
    }
  }, [columnCount, itemGap, items, revision]);

  useEffect(() => {
    const onResize = () => {
      setColumnCount(getColumnCount(window.innerWidth));
      setRevision((value) => value + 1);
    };

    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Images and web fonts settle after the first paint; measure again then so the
  // columns stay level once the artwork has its real height. A width change of
  // the grid itself also picks up the column count, so the layout does not
  // depend on a window resize event alone.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let timer: ReturnType<typeof setTimeout> | undefined;
    const schedule = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => setRevision((value) => value + 1), 140);
    };

    let lastWidth = Math.round(container.clientWidth);
    const containerObserver = new ResizeObserver(() => {
      const width = Math.round(container.clientWidth);
      if (width === lastWidth) return;
      lastWidth = width;
      setColumnCount(getColumnCount(window.innerWidth));
      schedule();
    });
    containerObserver.observe(container);

    const itemObserver = new ResizeObserver(schedule);
    Array.from(container.children).forEach((child) => itemObserver.observe(child));
    document.fonts?.ready.then(schedule).catch(() => undefined);

    return () => {
      if (timer) clearTimeout(timer);
      containerObserver.disconnect();
      itemObserver.disconnect();
    };
  }, [items]);

  const containerStyle = {
    "--masonry-column-width": `calc((100% - ${(columnCount - 1) * COLUMN_GAP}px) / ${columnCount})`,
    height: placement.height > 0 ? `${placement.height}px` : undefined,
  } as CSSProperties;

  return (
    <div
      ref={containerRef}
      className={`work-masonry${animatePositions ? " work-masonry-settled" : ""}${className ? ` ${className}` : ""}`}
      style={containerStyle}
    >
      {items.map((item, index) => {
        const position = placement.positions[index];
        return (
          <div
            key={getKey(item)}
            className="work-masonry-item"
            style={{ transform: `translate3d(${position?.x ?? 0}px, ${position?.y ?? 0}px, 0)` }}
          >
            {renderItem(item, index)}
          </div>
        );
      })}
    </div>
  );
};
