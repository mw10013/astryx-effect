import { radiiOf, type Under } from "./clips.ts";
import { type Color, COLOR_PATTERN, over } from "./color.ts";
import { pixels, type Style } from "./document.ts";
import {
  type Border,
  type BoxGradient,
  COLOR_MARK,
  type Outline,
  type Shadow,
} from "./facts.ts";
import {
  EVERYWHERE,
  heightOf,
  intersect,
  isEmpty,
  type Rect,
  rectOf,
  SQUARE,
  widthOf,
} from "./geometry.ts";
import type { Layer, RawBox, RawLine } from "./paint.ts";
import type { Extra } from "./snapshot.ts";

export interface Element {
  readonly css: Style;
  readonly rect: Rect;
  readonly under: Under;
  readonly name: string;
  readonly order: number;
  readonly color: (css: string) => Color;
  readonly fade: (color: Color) => Color;
}

export interface BoxPaint {
  readonly layers: Layer[];
  readonly boxes: RawBox[];
  readonly lines: RawLine[];
}

const SIDES = ["top", "right", "bottom", "left"] as const;

const shadowsOf = (value: string, { color, fade }: Element) =>
  value === "none"
    ? []
    : value
        .split(/,(?![^(]*\))/u)
        .map((shadow): Shadow => {
          const inset = shadow.includes("inset");
          const found = shadow.match(COLOR_PATTERN)?.[0];
          const rest = shadow.replaceAll(COLOR_PATTERN, "");
          const offsets = (rest.match(/-?[\d.]+px/gu) ?? []).map(pixels);
          const unknown = rest.replaceAll(/-?[\d.]+px|inset/gu, "").trim();
          return {
            offsets,
            inset,
            color: fade(color(found ?? unknown)),
          };
        })
        .filter(
          ({ color: shade, offsets }) =>
            shade[3] > 0.01 && offsets.some((offset) => offset !== 0),
        );

const paintBackdrop = (
  { color, order }: Element,
  backdrop: Extra["backdrop"],
  view: Rect,
  { layers, boxes }: BoxPaint,
) => {
  if (backdrop === undefined) return;

  const [red, green, blue, alpha] = color(backdrop.color);
  const faded = alpha * backdrop.opacity;
  if (faded > 0.004) {
    layers.push({
      rect: view,
      clip: EVERYWHERE,
      radius: SQUARE,
      color: [red, green, blue, faded],
      order: order - 0.4,
      rounds: [],
    });
    boxes.push({
      rect: view,
      clipped: view,
      name: "backdrop",
      order: order - 0.4,
      radius: SQUARE,
      rounds: [],
      image: "",
      gradient: undefined,
      border: undefined,
      shadow: [],
      outline: undefined,
    });
  }
};

export const paintBox = (
  element: Element,
  { backdrop }: Extra,
  view: Rect,
): BoxPaint => {
  const { css, rect, under, name, order, color, fade } = element;
  const clipped = intersect(rect, under.clip);
  const painted: BoxPaint = { layers: [], boxes: [], lines: [] };
  const { layers, boxes, lines } = painted;
  paintBackdrop(element, backdrop, view, painted);

  const [top, right, bottom, left] = SIDES.map((side): Border => {
    const style = css(`border-${side}-style`);
    return {
      width: style === "none" ? 0 : pixels(css(`border-${side}-width`)),
      color: fade(color(css(`border-${side}-color`))),
      style,
    };
  }) as [Border, Border, Border, Border];
  const radius = radiiOf(css, rect);

  let image = "";
  let gradient: BoxGradient | undefined;
  let flats = [color(css("background-color"))];
  const background = css("background-image");
  if (background !== "none") {
    const stops = (background.match(COLOR_PATTERN) ?? []).map(color);
    const [first] = stops;
    const isFlat =
      first !== undefined &&
      stops.every((stop) =>
        stop.every(
          (value, channel) => Math.abs(value - (first[channel] ?? 0)) < 0.004,
        ),
      );
    if (background.includes("url(")) {
      image = background.slice(0, 200);
    } else if (isFlat && css("background-size") === "auto") {
      flats.push(first);
    } else if (stops.some((stop) => stop[3] > 0)) {
      image = "gradient";
      gradient = {
        written: [
          background.replaceAll(COLOR_PATTERN, COLOR_MARK),
          css("background-size"),
          css("background-position"),
          css("background-repeat"),
        ].join(" "),
        colors: stops.map(fade),
      };
      const [red, green, blue, alpha] = [0, 1, 2, 3].map(
        (channel) =>
          stops.reduce((sum, stop) => sum + (stop[channel] ?? 0), 0) /
          stops.length,
      ) as [number, number, number, number];
      flats.push([red, green, blue, alpha]);
    }
  }
  if (css("background-clip") === "text") {
    flats = [];
    image = "";
    gradient = undefined;
  }
  if (!isEmpty(clipped)) {
    const area =
      css("background-clip") === "border-box"
        ? rect
        : rectOf(
            rect.left + left.width,
            rect.top + top.width,
            rect.right - right.width,
            rect.bottom - bottom.width,
          );
    for (const flat of flats) {
      if (flat[3] * under.opacity > 0.004) {
        layers.push({
          rect: area,
          clip: under.clip,
          radius,
          color: fade(flat),
          order,
          rounds: under.rounds,
        });
      }
    }
  }

  const borders = [top, right, bottom, left];
  const visible = borders.map(
    (border) => border.width > 0 && border.color[3] > 0.004,
  );
  const isAllRound =
    visible.every(Boolean) &&
    borders.every(
      (border) =>
        border.width === top.width &&
        border.style === top.style &&
        border.color.every(
          (value, channel) =>
            Math.abs(value - (top.color[channel] ?? 0)) < 0.01,
        ),
    );
  if (isAllRound) {
    layers.push({
      rect,
      clip: under.clip,
      radius,
      color: top.color,
      order: order + 0.3,
      rounds: under.rounds,
      hole: rectOf(
        rect.left + top.width,
        rect.top + top.width,
        rect.right - top.width,
        rect.bottom - top.width,
      ),
    });
  } else {
    const strips = [
      rectOf(rect.left, rect.top, rect.right, rect.top + top.width),
      rectOf(rect.right - right.width, rect.top, rect.right, rect.bottom),
      rectOf(rect.left, rect.bottom - bottom.width, rect.right, rect.bottom),
      rectOf(rect.left, rect.top, rect.left + left.width, rect.bottom),
    ];
    borders.forEach((border, side) => {
      const strip = strips[side];
      if (!visible[side] || strip === undefined) return;
      layers.push({
        rect: strip,
        clip: under.clip,
        radius: SQUARE,
        color: border.color,
        order: order + 0.3,
        rounds: under.rounds,
      });
      lines.push({
        rect: strip,
        clipped: intersect(strip, under.clip),
        name,
        order,
        beneath: order + 0.1,
        style: border.style,
        color: border.color,
      });
    });
  }

  const shadow = shadowsOf(css("box-shadow"), element);
  const outlineColor = color(css("outline-color"));
  const outline: Outline | undefined =
    css("outline-style") !== "none" &&
    pixels(css("outline-width")) > 0 &&
    outlineColor[3] > 0.01
      ? {
          width: pixels(css("outline-width")),
          offset: pixels(css("outline-offset")),
          style: css("outline-style"),
          color: fade(outlineColor),
        }
      : undefined;
  const isFilled = flats.some((flat) => flat[3] > 0.004);
  if (
    !isFilled &&
    image === "" &&
    !isAllRound &&
    shadow.length === 0 &&
    outline === undefined
  ) {
    return painted;
  }
  if (isEmpty(clipped)) return painted;
  if (
    isFilled &&
    Math.min(widthOf(clipped), heightOf(clipped)) <= 2 &&
    !isAllRound &&
    shadow.length === 0 &&
    image === ""
  ) {
    const stacked = flats.reduce((below, above) => {
      if (below[3] === 0) return above;
      const [red, green, blue] = over(above, below);
      return [red, green, blue, 1 - (1 - below[3]) * (1 - above[3])];
    });
    lines.push({
      rect,
      clipped,
      name,
      order,
      beneath: order - 0.2,
      style: "solid",
      color: fade(stacked),
    });
    return painted;
  }
  boxes.push({
    rect,
    clipped,
    name,
    order,
    radius,
    rounds: under.rounds,
    image,
    gradient,
    border: isAllRound ? top : undefined,
    shadow,
    outline,
  });
  return painted;
};
