import { CSSProperties, ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";

const COLUMN_GAP = 24;
const ITEM_GAP = 40;
const ITEM_GAP_PHONE = 32;
/** A placed card may swap columns when that keeps the column ends level, but a
 *  swap costs this many virtual pixels, so a needless back-and-forth is not
 *  worth a 3px tidier bottom edge. */
const COLUMN_CHANGE_COST = 6;
const BEAM_WIDTH = 400;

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

interface SearchState {
  totals: number[];
  columns: number[];
  changes: number;
}

const endOf = (totals: number[]) => {
  let tallest = 0;
  for (const total of totals) tallest = Math.max(tallest, total);
  return tallest;
};

/**
 * Splits the cards over the columns so the column ends sit on one line without
 * scrambling the order: the first row keeps the first cards in reading order,
 * and every later card picks the column that keeps the tallest column shortest
 * (a little backtracking over a beam of candidate layouts, since the greedy
 * choice can leave a tall last card hanging past the others).
 *
 * Each card's own position in its column stays in list order.
 */
const assignColumns = (heights: number[], columnCount: number, gap: number): number[] => {
  if (columnCount <= 1) return heights.map(() => 0);

  const count = heights.length;
  const remaining = new Array<number>(count + 1).fill(0);
  for (let index = count - 1; index >= 0; index -= 1) {
    remaining[index] = remaining[index + 1] + heights[index] + gap;
  }

  const head = Math.min(columnCount, count);
  const totals = new Array<number>(columnCount).fill(0);
  const columns: number[] = [];
  for (let index = 0; index < head; index += 1) {
    totals[index] += heights[index] + gap;
    columns.push(index);
  }
  let beam: SearchState[] = [{ totals, columns, changes: head - 1 }];

  for (let index = head; index < count; index += 1) {
    const candidates: { state: SearchState; cost: number }[] = [];

    for (const state of beam) {
      const last = state.columns[state.columns.length - 1];
      for (let column = 0; column < columnCount; column += 1) {
        const nextTotals = state.totals.slice();
        nextTotals[column] += heights[index] + gap;
        const changes = state.changes + (column === last ? 0 : 1);
        // No layout can end below the tallest column or the average, so that
        // floor is what ranks a partial layout.
        const floor = Math.max(endOf(nextTotals), (nextTotals.reduce((sum, value) => sum + value, 0) + remaining[index + 1]) / columnCount);
        candidates.push({
          state: { totals: nextTotals, columns: state.columns.concat(column), changes },
          cost: floor + COLUMN_CHANGE_COST * changes,
        });
      }
    }

    candidates.sort((a, b) => a.cost - b.cost);
    beam = candidates.slice(0, BEAM_WIDTH).map((candidate) => candidate.state);
  }

  let best = beam[0];
  let bestCost = Infinity;
  for (const state of beam) {
    const cost = endOf(state.totals) + COLUMN_CHANGE_COST * state.changes;
    if (cost < bestCost) {
      bestCost = cost;
      best = state;
    }
  }
  return best.columns;
};

/**
 * A Pinterest-style masonry: every card keeps its own height (no shared frame,
 * no crop) and the columns are balanced by assigning each card to a column, so
 * the board keeps varied sizes and still ends on an even line.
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
    const heights = elements.map((element) => element.getBoundingClientRect().height);
    const columns = assignColumns(heights, columnCount, itemGap);

    const totals = new Array<number>(columnCount).fill(0);
    const positions = heights.map((height, index) => {
      const column = columns[index] ?? index % columnCount;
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
