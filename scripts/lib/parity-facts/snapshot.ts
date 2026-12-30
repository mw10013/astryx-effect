/**
 * What the browser says a page paints: Chromium's layout and paint order
 * (CDP `DOMSnapshot`, which includes pseudo-elements), and what only a
 * script in the page can tell, such as an SVG path's outline on screen or the
 * text a field shows. Nothing else in the check talks to the browser about
 * what it draws.
 */
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import type { CDPSession, Page } from "playwright";

import type { Point, Rect } from "./geometry.ts";

export const STYLES = [
  "position",
  "display",
  "visibility",
  "opacity",
  "overflow-x",
  "overflow-y",
  "transform",
  "contain",
  "clip-path",
  "clip",
  "background-color",
  "background-image",
  "background-clip",
  "background-size",
  "z-index",
  "border-top-width",
  "border-right-width",
  "border-bottom-width",
  "border-left-width",
  "border-top-style",
  "border-right-style",
  "border-bottom-style",
  "border-left-style",
  "border-top-color",
  "border-right-color",
  "border-bottom-color",
  "border-left-color",
  "border-top-left-radius",
  "border-top-right-radius",
  "border-bottom-right-radius",
  "border-bottom-left-radius",
  "box-shadow",
  "outline-style",
  "outline-width",
  "outline-offset",
  "outline-color",
  "color",
  "-webkit-text-fill-color",
  "font-size",
  "font-weight",
  "font-style",
  "font-family",
  "letter-spacing",
  "text-decoration-line",
  "text-decoration-color",
  "text-decoration-style",
  "text-overflow",
  "text-shadow",
  "fill",
  "stroke",
  "fill-opacity",
  "stroke-opacity",
  "stroke-dasharray",
  "stroke-linecap",
  "filter",
  "backdrop-filter",
  "mask-image",
  "mask-size",
  "mask-position",
  "mask-repeat",
  "mask-composite",
  "appearance",
] as const;

export type StyleName = (typeof STYLES)[number];

/** A gradient or pattern as the page's computed styles write it. */
export interface PaintServer {
  readonly element: string;
  readonly stops: readonly {
    readonly color: string;
    readonly opacity: string;
    readonly offset: number;
  }[];
}

/** An element's fact the snapshot can't say, keyed by the attribute below. */
export interface Extra {
  /** An SVG shape's outline, sampled, in page px; empty when it draws none. */
  points?: Point[];
  stroke?: number;
  /** The gradient or pattern `fill` points to. */
  fill?: PaintServer | undefined;
  strokePaint?: PaintServer | undefined;
  /** An SVG `clip-path`'s first shape, in page px. */
  clip?: Rect;
  /** In the top layer. */
  top?: boolean;
  backdrop?: { readonly color: string; readonly opacity: number } | undefined;
  field?: {
    readonly text: string;
    readonly color: string;
    readonly rect: Rect;
    readonly size: string;
    readonly weight: string;
  };
}

/** Marks an element of the page, so its snapshot node finds its `Extra`. */
export const EXTRA_ATTRIBUTE = "data-parity-fact";

/** Runs in the page, so it can use nothing outside its own body. */
const readExtras = (attribute: string) => {
  const extras: Extra[] = [];
  const put = (element: Element, extra: Extra) => {
    const known = element.getAttribute(attribute);
    if (known === null) {
      element.setAttribute(attribute, String(extras.length));
      extras.push(extra);
    } else {
      Object.assign(extras[Number(known)] ?? {}, extra);
    }
  };
  const paintServer = (value: string): PaintServer | undefined => {
    const id = /url\("?#(?<id>[^")]+)"?\)/u.exec(value)?.groups?.id;
    if (id === undefined) return undefined;
    const server = document.querySelector(`#${CSS.escape(id)}`);
    if (server === null) return { element: "missing", stops: [] };
    const stops = [...server.querySelectorAll("stop")].map((stop) => {
      const style = getComputedStyle(stop);
      return {
        color: style.stopColor,
        opacity: style.stopOpacity,
        offset: stop.offset.baseVal,
      };
    });
    return { element: server.nodeName, stops };
  };
  const onScreen = (element: SVGGraphicsElement, x: number, y: number) => {
    const matrix = element.getScreenCTM();
    if (matrix === null) return { x, y };
    return {
      x: matrix.a * x + matrix.c * y + matrix.e + scrollX,
      y: matrix.b * x + matrix.d * y + matrix.f + scrollY,
    };
  };

  for (const element of document.querySelectorAll(":popover-open, :modal")) {
    const backdrop = getComputedStyle(element, "::backdrop");
    put(element, {
      top: true,
      backdrop:
        backdrop.display === "none"
          ? undefined
          : {
              color: backdrop.backgroundColor,
              opacity: Number(backdrop.opacity),
            },
    });
  }

  for (const element of document.querySelectorAll(
    "path,circle,ellipse,rect,line,polyline,polygon",
  )) {
    if (
      !(element instanceof SVGGeometryElement) ||
      element.closest("defs,clipPath,mask,marker,pattern,symbol") !== null
    ) {
      continue;
    }
    const matrix = element.getScreenCTM();
    if (matrix === null) continue;
    let length = 0;
    try {
      length = element.getTotalLength();
      element.getPointAtLength(0);
    } catch {
      // A shape with no geometry, such as an empty path, draws nothing.
      put(element, { points: [], stroke: 0 });
      continue;
    }
    const style = getComputedStyle(element);
    if (length === 0 && style.strokeLinecap === "butt") {
      put(element, { points: [], stroke: 0 });
      continue;
    }
    const samples = 96;
    const points = Array.from({ length: samples + 1 }, (_, index) => {
      const point = element.getPointAtLength((length * index) / samples);
      return onScreen(element, point.x, point.y);
    });
    const scale =
      style.vectorEffect === "non-scaling-stroke"
        ? 1
        : Math.sqrt(Math.abs(matrix.a * matrix.d - matrix.b * matrix.c));
    put(element, {
      points,
      stroke:
        style.stroke === "none"
          ? 0
          : // oxlint-disable-next-line unicorn/prefer-number-coercion -- "2px"
            Number.parseFloat(style.strokeWidth) * scale,
      fill: paintServer(style.fill),
      strokePaint: paintServer(style.stroke),
    });
  }

  for (const element of document.querySelectorAll<SVGGraphicsElement>(
    "svg [clip-path], svg [style*=clip-path]",
  )) {
    const id = /url\("?#(?<id>[^")]+)"?\)/u.exec(
      getComputedStyle(element).clipPath,
    )?.groups?.id;
    const shape =
      id === undefined
        ? undefined
        : document.querySelector(`#${CSS.escape(id)}`)?.firstElementChild;
    if (!(shape instanceof SVGGraphicsElement)) continue;
    if (element.getScreenCTM() === null) continue;
    const bounds = shape.getBBox();
    const from = onScreen(element, bounds.x, bounds.y);
    const to = onScreen(
      element,
      bounds.x + bounds.width,
      bounds.y + bounds.height,
    );
    put(element, {
      clip: { left: from.x, top: from.y, right: to.x, bottom: to.y },
    });
  }

  for (const field of document.querySelectorAll<
    HTMLInputElement | HTMLTextAreaElement
  >("input,textarea")) {
    const skipped = ["checkbox", "radio", "range", "color", "file", "hidden"];
    if (skipped.includes(field.type)) continue;
    const style = getComputedStyle(field);
    const placeholder = getComputedStyle(field, "::placeholder");
    const box = field.getBoundingClientRect();
    if (box.width < 2) continue;
    let text = field.placeholder;
    if (field.value !== "") {
      text =
        field.type === "password"
          ? "•".repeat(field.value.length)
          : field.value;
    }
    if (text === "") continue;
    // oxlint-disable-next-line unicorn/prefer-number-coercion -- "14px"
    const size = (value: string) => Number.parseFloat(value);
    const measure = document.createElement("canvas").getContext("2d");
    if (measure === null) continue;
    measure.font = style.font;
    const width = measure.measureText(text).width;
    const left =
      box.left + size(style.borderLeftWidth) + size(style.paddingLeft);
    const right =
      box.right - size(style.borderRightWidth) - size(style.paddingRight);
    let start = left;
    if (style.textAlign === "center") start = (left + right - width) / 2;
    else if (
      style.textAlign === "right" ||
      (style.textAlign === "end" && style.direction === "ltr")
    ) {
      start = right - width;
    }
    const lineHeight = size(style.fontSize) * 1.2;
    const top = box.top + size(style.borderTopWidth) + size(style.paddingTop);
    const bottom =
      box.bottom - size(style.borderBottomWidth) - size(style.paddingBottom);
    const isTextArea = field.nodeName === "TEXTAREA";
    const y = isTextArea ? top : (top + bottom - lineHeight) / 2;
    // A text area whose text wraps has its whole content box as its place.
    const wraps = isTextArea && width > right - left;
    put(field, {
      field: {
        text,
        color: field.value === "" ? placeholder.color : style.color,
        rect: wraps
          ? {
              left: left + scrollX,
              top: top + scrollY,
              right: right + scrollX,
              bottom: Math.max(bottom, y + lineHeight) + scrollY,
            }
          : {
              left: start + scrollX,
              top: y + scrollY,
              right: Math.min(right, start + width) + scrollX,
              bottom: y + lineHeight + scrollY,
            },
        size: style.fontSize,
        weight: style.fontWeight,
      },
    });
  }

  return {
    extras,
    backgrounds: [
      getComputedStyle(document.documentElement).backgroundColor,
      getComputedStyle(document.body).backgroundColor,
    ],
    dark: getComputedStyle(document.documentElement).colorScheme.includes(
      "dark",
    ),
    scroll: { x: scrollX, y: scrollY },
  };
};

const domSnapshot = (cdp: CDPSession) =>
  cdp.send("DOMSnapshot.captureSnapshot", {
    computedStyles: [...STYLES],
    includePaintOrder: true,
  });

export type DomSnapshot = Awaited<ReturnType<typeof domSnapshot>>;

export interface Captured extends ReturnType<typeof readExtras> {
  readonly snapshot: DomSnapshot;
  readonly viewport: { readonly width: number; readonly height: number };
}

export class CaptureError extends Schema.TaggedError<CaptureError>()(
  "CaptureError",
  { cause: Schema.Defect() },
) {
  override get message() {
    return `could not read the page: ${String(this.cause)}`;
  }
}

export const capture = Effect.fn("Snapshot.capture")(function* (
  page: Page,
  cdp: CDPSession,
) {
  return yield* Effect.tryPromise({
    try: async (): Promise<Captured> => {
      const viewport = page.viewportSize() ?? { width: 1280, height: 800 };
      // The script marks the elements it reads, so it runs first.
      const extras = await page.evaluate(readExtras, EXTRA_ATTRIBUTE);
      const snapshot = await domSnapshot(cdp);
      return { ...extras, snapshot, viewport };
    },
    catch: (cause) => new CaptureError({ cause }),
  });
});
