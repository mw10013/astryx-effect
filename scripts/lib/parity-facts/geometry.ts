/** Rectangles and points on a page, in CSS pixels. */

export interface Rect {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

export interface Point {
  readonly x: number;
  readonly y: number;
}

/** Corner radii: top left, top right, bottom right, bottom left. */
export type Radii = readonly [number, number, number, number];

export const SQUARE: Radii = [0, 0, 0, 0];

export const EVERYWHERE: Rect = {
  left: -1e6,
  top: -1e6,
  right: 1e6,
  bottom: 1e6,
};

export const rectOf = (
  left: number,
  top: number,
  right: number,
  bottom: number,
): Rect => ({ left, top, right, bottom });

export const widthOf = ({ left, right }: Rect) => right - left;

export const heightOf = ({ top, bottom }: Rect) => bottom - top;

export const centerOf = ({ left, top, right, bottom }: Rect): Point => ({
  x: (left + right) / 2,
  y: (top + bottom) / 2,
});

export const grow = (rect: Rect, by: number): Rect => ({
  left: rect.left - by,
  top: rect.top - by,
  right: rect.right + by,
  bottom: rect.bottom + by,
});

export const intersect = (a: Rect, b: Rect): Rect => ({
  left: Math.max(a.left, b.left),
  top: Math.max(a.top, b.top),
  right: Math.min(a.right, b.right),
  bottom: Math.min(a.bottom, b.bottom),
});

export const union = (a: Rect, b: Rect): Rect => ({
  left: Math.min(a.left, b.left),
  top: Math.min(a.top, b.top),
  right: Math.max(a.right, b.right),
  bottom: Math.max(a.bottom, b.bottom),
});

/** Too thin to draw anything. */
export const isEmpty = (rect: Rect) =>
  widthOf(rect) < 0.3 || heightOf(rect) < 0.3;

/** Each edge of `a` within `by` of `b`'s. */
export const isNear = (a: Rect, b: Rect, by: number) =>
  Math.abs(a.left - b.left) <= by &&
  Math.abs(a.top - b.top) <= by &&
  Math.abs(a.right - b.right) <= by &&
  Math.abs(a.bottom - b.bottom) <= by;

export const contains = (rect: Rect, { x, y }: Point) =>
  x >= rect.left && x < rect.right && y >= rect.top && y < rect.bottom;

/** `inner` lies inside `outer`, give or take `slack`. */
export const encloses = (outer: Rect, inner: Rect, slack = 0) =>
  inner.left >= outer.left - slack &&
  inner.top >= outer.top - slack &&
  inner.right <= outer.right + slack &&
  inner.bottom <= outer.bottom + slack;

/** The two rects overlap or lie less than `by` apart. */
export const isWithin = (a: Rect, b: Rect, by: number) =>
  a.left - by < b.right &&
  b.left - by < a.right &&
  a.top - by < b.bottom &&
  b.top - by < a.bottom;

export const insideRounded = (rect: Rect, radii: Radii, point: Point) => {
  if (!contains(rect, point)) return false;
  const corners = [
    [rect.left, rect.top, 1, 1],
    [rect.right, rect.top, -1, 1],
    [rect.right, rect.bottom, -1, -1],
    [rect.left, rect.bottom, 1, -1],
  ] as const;
  return corners.every(([x, y, towardX, towardY], index) => {
    const radius = radii[index] ?? 0;
    const dx = radius - (point.x - x) * towardX;
    const dy = radius - (point.y - y) * towardY;
    return dx <= 0 || dy <= 0 || dx * dx + dy * dy <= radius * radius;
  });
};

/** `count` × `count` points spread over `rect`, just inside its edges. */
export const sampleGrid = (rect: Rect, count = 5): readonly Point[] => {
  const insetX = Math.min(1, widthOf(rect) / 4);
  const insetY = Math.min(1, heightOf(rect) / 4);
  return Array.from({ length: count * count }, (_, index) => ({
    x:
      rect.left +
      insetX +
      ((widthOf(rect) - 2 * insetX) * (index % count)) / (count - 1),
    y:
      rect.top +
      insetY +
      ((heightOf(rect) - 2 * insetY) * Math.floor(index / count)) / (count - 1),
  }));
};

/** How far `point` is from the nearest segment of the polyline. */
export const distanceToLine = (point: Point, line: readonly Point[]) => {
  let best = Number.POSITIVE_INFINITY;
  for (let index = 1; index < line.length; index += 1) {
    const from = line[index - 1];
    const to = line[index];
    if (from === undefined || to === undefined) continue;
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const length = dx * dx + dy * dy;
    const along =
      length === 0
        ? 0
        : Math.max(
            0,
            Math.min(
              1,
              ((point.x - from.x) * dx + (point.y - from.y) * dy) / length,
            ),
          );
    best = Math.min(
      best,
      Math.hypot(point.x - from.x - along * dx, point.y - from.y - along * dy),
    );
  }
  return best;
};
