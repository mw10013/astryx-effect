import { type Document, pixels, type Style } from "./document.ts";
import {
  heightOf,
  intersect,
  type Radii,
  type Rect,
  rectOf,
  widthOf,
} from "./geometry.ts";

export interface Round {
  readonly rect: Rect;
  readonly radius: Radii;
}

export interface Under {
  readonly opacity: number;
  readonly clip: Rect;
  readonly decoration: { readonly line: string; readonly color: string };
  readonly cutBy: string;
  readonly rounds: readonly Round[];
}

const CORNERS = [
  "border-top-left-radius",
  "border-top-right-radius",
  "border-bottom-right-radius",
  "border-bottom-left-radius",
] as const;

/** Each corner's radius, scaled down to fit as the browser scales them. */
export const radiiOf = (style: Style, rect: Rect): Radii => {
  const [topLeft = 0, topRight = 0, bottomRight = 0, bottomLeft = 0] =
    CORNERS.map((corner) => {
      const value = style(corner);
      return value.includes("%")
        ? (pixels(value) / 100) * Math.min(widthOf(rect), heightOf(rect))
        : pixels(value);
    });
  const fit = Math.min(
    1,
    widthOf(rect) /
      Math.max(1e-6, topLeft + topRight, bottomRight + bottomLeft),
    heightOf(rect) /
      Math.max(1e-6, topLeft + bottomLeft, topRight + bottomRight),
  );
  return [topLeft * fit, topRight * fit, bottomRight * fit, bottomLeft * fit];
};

/**
 * The opacity and clips over an element's contents, following containing
 * blocks, not only parents.
 */
export const environment = (
  document: Document,
  view: Rect,
  viewportOnly: boolean,
) => {
  const { style, bounds, up, parent, type, extra } = document;
  const memo = new Map<number, Under>();
  const root: Under = {
    opacity: 1,
    clip: viewportOnly ? view : rectOf(view.left, 0, view.right, 1e6),
    decoration: { line: "", color: "" },
    cutBy: "",
    rounds: [],
  };
  const isRoot = (node: number) => node < 0 || type(node) === 9;
  const isHidden = (value: string) =>
    /^rect\(0px,? 0px,? 0px,? 0px\)$/u.test(value);

  const inside = (node: number): Under => {
    if (isRoot(node)) return root;
    const known = memo.get(node);
    if (known !== undefined) return known;
    const under = own(node);
    const css = style(node);
    const rect = bounds(node);
    let { clip, cutBy, rounds } = under;
    if (!/^(?:inline|contents)$/u.test(css("display")) && parent(node) > 1) {
      const sideways = css("overflow-x") !== "visible";
      const downward = css("overflow-y") !== "visible";
      if (sideways || downward) {
        clip = intersect(
          clip,
          rectOf(
            sideways ? rect.left + pixels(css("border-left-width")) : -1e6,
            downward ? rect.top + pixels(css("border-top-width")) : -1e6,
            sideways ? rect.right - pixels(css("border-right-width")) : 1e6,
            downward ? rect.bottom - pixels(css("border-bottom-width")) : 1e6,
          ),
        );
        if (sideways) cutBy = css("text-overflow");
        if (sideways && downward) {
          const radius = radiiOf(css, rect);
          if (radius.some((value) => value > 0)) {
            rounds = [...under.rounds, { rect, radius }];
          }
        }
      }
    }
    const line = css("text-decoration-line");
    const setTo = (
      name: "text-decoration-thickness" | "text-underline-offset",
      suffix: string,
    ) => (css(name) === "auto" ? [] : [`${css(name)} ${suffix}`]);
    const found: Under = {
      ...under,
      clip,
      cutBy,
      rounds,
      decoration:
        line === "none"
          ? under.decoration
          : {
              line: [
                line,
                css("text-decoration-style"),
                ...setTo("text-decoration-thickness", "thick"),
                ...setTo("text-underline-offset", "off"),
              ].join(" "),
              color: css("text-decoration-color"),
            },
    };
    memo.set(node, found);
    return found;
  };

  const own = (node: number): Under => {
    const css = style(node);
    const found = extra(node);
    let under = inside(found.top === true ? -1 : up(node));
    if (found.top === true) under = { ...under, clip: view };
    const position = css("position");
    if (
      found.top !== true &&
      (position === "absolute" || position === "fixed")
    ) {
      const holds = (ancestor: number) => {
        const around = style(ancestor);
        return (
          around("transform") !== "none" ||
          around("filter") !== "none" ||
          /paint|layout|strict|content/u.test(around("contain")) ||
          extra(ancestor).top === true ||
          (position === "absolute" && around("position") !== "static")
        );
      };
      let block = up(node);
      while (!isRoot(block) && !holds(block)) block = up(block);
      under = {
        ...inside(block),
        ...(isRoot(block) && position === "fixed" ? { clip: view } : {}),
        opacity: under.opacity,
      };
    }
    const rect = bounds(node);
    let { clip } = under;
    if (found.clip !== undefined) clip = intersect(clip, found.clip);
    const inset = /^inset\((?<sides>.*?)(?: round .*)?\)$/u
      .exec(css("clip-path"))
      ?.groups?.sides?.split(" ");
    if (inset !== undefined) {
      const [top = 0, right = 0, bottom = 0, left = 0] = [0, 1, 2, 3].map(
        (side) => {
          const value = inset[side] ?? inset[side - 2] ?? inset[0] ?? "0";
          if (!value.endsWith("%")) return pixels(value);
          const whole = side % 2 === 0 ? heightOf(rect) : widthOf(rect);
          return (pixels(value) / 100) * whole;
        },
      );
      clip = intersect(
        clip,
        rectOf(
          rect.left + left,
          rect.top + top,
          rect.right - right,
          rect.bottom - bottom,
        ),
      );
    }
    if (css("clip") !== "auto" && isHidden(css("clip"))) {
      clip = rectOf(0, 0, 0, 0);
    }
    return {
      ...under,
      opacity: under.opacity * Number(css("opacity") || "1"),
      clip,
    };
  };

  return { inside, own };
};

/**
 * The nodes in the order they paint: by paint layer, then by tree. A layer's
 * own background paints before its children of negative `z-index`, and its
 * contents after them.
 */
export const paintRows = (document: Document) => {
  const { layout, parent, type, style } = document;
  const owners = new Map<number, number>();
  layout.nodeIndex.forEach((node, row) => {
    const order = layout.paintOrders?.[row] ?? 0;
    if (!owners.has(order)) owners.set(order, node);
  });
  const isWithin = (node: number, ancestor: number) => {
    let at = node;
    while (at > ancestor) at = parent(at);
    return at === ancestor;
  };
  const contents = new Map<number, number>();
  for (const [order, owner] of owners) {
    let last = order;
    let below = -1;
    for (let next = order + 1; owners.has(next); next += 1) {
      const node = owners.get(next) ?? -1;
      if (below >= 0 && isWithin(node, below)) {
        last = next;
        continue;
      }
      if (
        type(node) === 1 &&
        pixels(style(node)("z-index")) < 0 &&
        isWithin(node, owner)
      ) {
        below = node;
        last = next;
      } else {
        break;
      }
    }
    contents.set(order, last === order ? order : last + 0.5);
  }
  return layout.nodeIndex
    .map((node, row) => {
      const order = layout.paintOrders?.[row] ?? 0;
      return {
        node,
        row,
        turn:
          owners.get(order) === node ? order : (contents.get(order) ?? order),
      };
    })
    .toSorted((a, b) => a.turn - b.turn || a.row - b.row);
};
