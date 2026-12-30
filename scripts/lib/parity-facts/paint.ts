/**
 * What each node of a snapshot paints: its layers of color in paint order,
 * under its opacity and clips, and the pieces `read.ts` joins into facts. The
 * layers give the color at any point.
 */
import { paintBox } from "./box-paint.ts";
import { environment, paintRows, type Round } from "./clips.ts";
import { type Color, over, parseColor, TRANSPARENT } from "./color.ts";
import { documentOf, pixels } from "./document.ts";
import type {
  Border,
  Decoration,
  Drawing,
  Gradient,
  Outline,
  Shadow,
  Text,
} from "./facts.ts";
import {
  contains,
  insideRounded,
  intersect,
  isEmpty,
  type Point,
  type Radii,
  type Rect,
  rectOf,
  sampleGrid,
} from "./geometry.ts";
import type { Captured, PaintServer } from "./snapshot.ts";

/** One area of one color, clipped. A `hole` leaves the inside of a border out. */
export interface Layer {
  readonly rect: Rect;
  readonly clip: Rect;
  readonly radius: Radii;
  readonly color: Color;
  readonly order: number;
  readonly rounds: readonly Round[];
  readonly hole?: Rect | undefined;
}

/** A box's parts, from one element. */
export interface RawBox {
  readonly rect: Rect;
  readonly clipped: Rect;
  readonly name: string;
  readonly order: number;
  readonly radius: Radii;
  readonly rounds: readonly Round[];
  readonly image: string;
  readonly border: Border | undefined;
  readonly shadow: readonly Shadow[];
  readonly outline: Outline | undefined;
}

export interface RawLine {
  readonly rect: Rect;
  readonly clipped: Rect;
  readonly name: string;
  readonly order: number;
  /** The paint order to look beneath for what it is drawn on. */
  readonly beneath: number;
  readonly color: Color;
}

export type RawText = Omit<Text, "kind" | "contrast" | "fill"> & {
  readonly color: Color;
};

export type RawDrawing = Omit<
  Drawing,
  "kind" | "contrast" | "fill" | "stroke"
> & {
  /** The `svg` element it is in. */
  readonly svg: number;
  readonly fillColor: Color;
  readonly strokeColor: Color;
};

export interface RawPicture {
  readonly rect: Rect;
  readonly clipped: Rect;
  readonly name: string;
  readonly order: number;
  readonly source: string;
}

export interface Painting {
  /** The color of the canvas under everything. */
  readonly base: Color;
  readonly layers: readonly Layer[];
  readonly boxes: readonly RawBox[];
  readonly lines: readonly RawLine[];
  readonly texts: readonly RawText[];
  readonly drawings: readonly RawDrawing[];
  readonly pictures: readonly RawPicture[];
  readonly unread: readonly string[];
}

const hits = (layer: Layer, point: Point) =>
  contains(layer.clip, point) &&
  insideRounded(layer.rect, layer.radius, point) &&
  layer.rounds.every((round) =>
    insideRounded(round.rect, round.radius, point),
  ) &&
  !(layer.hole !== undefined && contains(layer.hole, point));

/** The color the layers up to a paint order make at a point. */
export const colorAt = (
  { base, layers }: Pick<Painting, "base" | "layers">,
  point: Point,
  upTo = Number.POSITIVE_INFINITY,
) => {
  let color = base;
  for (const layer of layers) {
    if (layer.order <= upTo && hits(layer, point)) {
      color = over(layer.color, color);
    }
  }
  return color;
};

/** The share of a rect that opaque layers painted later cover. */
export const coverage = (
  { layers }: Pick<Painting, "layers">,
  rect: Rect,
  order: number,
) => {
  const points = sampleGrid(rect);
  const covered = points.filter((point) =>
    layers.some(
      (layer) =>
        layer.order > order + 0.35 &&
        layer.color[3] > 0.95 &&
        hits(layer, point),
    ),
  );
  return covered.length / points.length;
};

export const paint = (
  captured: Captured,
  { viewportOnly }: { readonly viewportOnly: boolean },
): Painting => {
  const document = documentOf(captured);
  const { layout, textBoxes, text, type, tag, attributes, up, label } =
    document;
  const { scroll, viewport } = captured;
  const view = rectOf(
    scroll.x,
    scroll.y,
    scroll.x + viewport.width,
    scroll.y + viewport.height,
  );
  const { inside, own } = environment(document, view, viewportOnly);

  const unread = new Set<string>();
  const color = (css: string) => {
    const parsed = parseColor(css);
    if (parsed === undefined) unread.add(css);
    return parsed ?? TRANSPARENT;
  };

  const gradient = (server: PaintServer | undefined): Gradient | undefined =>
    server === undefined
      ? undefined
      : {
          element: server.element,
          stops: server.stops.map((stop) => {
            const parsed = color(stop.color);
            return {
              color: parsed,
              opacity: Number(stop.opacity || "1") * parsed[3],
              offset: stop.offset,
            };
          }),
        };

  const canvas: Color = captured.dark
    ? [18 / 255, 18 / 255, 18 / 255, 1]
    : [1, 1, 1, 1];
  const base = captured.backgrounds
    .map(color)
    .reduceRight((under, above) => over(above, under), canvas);

  const layers: Layer[] = [];
  const boxes: RawBox[] = [];
  const lines: RawLine[] = [];
  const texts: RawText[] = [];
  const drawings: RawDrawing[] = [];
  const pictures: RawPicture[] = [];

  const textRows = Map.groupBy(
    textBoxes.layoutIndex.map((row, index) => ({ row, index })),
    ({ row }) => row,
  );

  paintRows(document).forEach(({ node, row }, order) => {
    const nodeType = type(node);
    if (nodeType === 9) return;
    const holder = nodeType === 3 ? up(node) : node;
    if (holder < 0) return;
    const css = document.style(holder);
    if (css("visibility") !== "visible") return;
    const under = nodeType === 3 ? inside(holder) : own(node);
    if (under.opacity < 0.01) return;
    const fade = ([red, green, blue, alpha]: Color): Color => [
      red,
      green,
      blue,
      alpha * under.opacity,
    ];
    const name = label(holder);

    const words = textRows.get(row);
    if (words !== undefined) {
      const all = text(layout.text[row]);
      const paintsFill = /^(?:text|tspan|textPath)$/iu.test(tag(holder));
      for (const { index } of words) {
        const [x = 0, y = 0, width = 0, height = 0] =
          textBoxes.bounds[index] ?? [];
        const from = textBoxes.start[index] ?? 0;
        const run = all.slice(from, from + (textBoxes.length[index] ?? 0));
        if (run.trim() === "") continue;
        const rect = rectOf(x, y, x + width, y + height);
        const { line, color: lineColor } = under.decoration;
        const decoration: Decoration | undefined =
          line === "" ? undefined : { line, color: color(lineColor) };
        texts.push({
          rect,
          clipped: intersect(rect, under.clip),
          name,
          order,
          text: run,
          hangs: /\s$/u.test(run),
          color: fade(
            color(css(paintsFill ? "fill" : "-webkit-text-fill-color")),
          ),
          size: pixels(css("font-size")),
          weight: css("font-weight"),
          italic: css("font-style") !== "normal",
          decoration,
          cutBy: under.cutBy,
        });
      }
      return;
    }
    if (nodeType === 3) return;
    const found = document.extra(node);
    const rect = document.boundsOfRow(row);
    const element = tag(node);

    if (found.points !== undefined) {
      if (found.points.length === 0) return;
      const fill = color(
        found.fill === undefined ? css("fill") : "transparent",
      );
      const stroke = color(
        found.strokePaint === undefined ? css("stroke") : "transparent",
      );
      const opacity = (name_: "fill-opacity" | "stroke-opacity") =>
        Number(css(name_) || "1");
      drawings.push({
        rect,
        clipped: intersect(
          rectOf(
            rect.left - 0.5,
            rect.top - 0.5,
            rect.right + 0.5,
            rect.bottom + 0.5,
          ),
          under.clip,
        ),
        name,
        order,
        svg: up(node),
        parts: [found.points],
        fillColor: fade([
          fill[0],
          fill[1],
          fill[2],
          fill[3] * opacity("fill-opacity"),
        ]),
        strokeColor: fade([
          stroke[0],
          stroke[1],
          stroke[2],
          found.stroke === 0 ? 0 : stroke[3] * opacity("stroke-opacity"),
        ]),
        fillGradient: gradient(found.fill),
        strokeGradient: gradient(found.strokePaint),
        strokeWidth: found.stroke ?? 0,
        dashes: css("stroke-dasharray"),
      });
      return;
    }
    if (
      /^(?:g|defs|text|tspan|clipPath|linearGradient|stop|title|desc|use)$/u.test(
        element,
      )
    ) {
      return;
    }
    const { field } = found;
    if (field !== undefined) {
      texts.push({
        rect: field.rect,
        clipped: intersect(field.rect, under.clip),
        name,
        order,
        text: field.text,
        hangs: false,
        color: fade(color(field.color)),
        size: pixels(field.size),
        weight: field.weight,
        italic: false,
        decoration: undefined,
        cutBy: "",
      });
    }
    const clipped = intersect(rect, under.clip);
    if (
      /^(?:IMG|CANVAS|VIDEO|IFRAME|image)$/u.test(element) &&
      !isEmpty(clipped)
    ) {
      const source =
        element === "IMG"
          ? `image ${(attributes(node).src ?? "").slice(-60)}`
          : element.toLowerCase();
      pictures.push({ rect, clipped, name, order, source });
    }

    const painted = paintBox(
      { css, rect, under, name, order, color, fade },
      found,
      view,
    );
    layers.push(...painted.layers);
    boxes.push(...painted.boxes);
    lines.push(...painted.lines);
  });

  return {
    base,
    layers,
    boxes,
    lines,
    texts,
    drawings,
    pictures,
    unread: [...unread],
  };
};
