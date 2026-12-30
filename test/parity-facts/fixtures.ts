export interface Pair {
  readonly name: string;
  readonly astryx: string;
  readonly port: string;
}

const html = (body: string, css = "") => `<!doctype html>
<html><head><meta charset="utf-8"><style>
:root { color-scheme: dark; }
body { margin: 0; padding: 16px; background: #121212; color: #ffffff; font: 14px Arial, sans-serif; }
${css}
</style></head><body>${body}</body></html>`;

export const pair = <A>(
  name: string,
  draw: (setting: A) => string,
  astryx: A,
  port: A,
): Pair => ({ name, astryx: html(draw(astryx)), port: html(draw(port)) });

const CROSS = "M2 2 L14 14 M14 2 L2 14";
export const CHECK = "M2 8 L6 14 L14 2";

const icon = (path: string) =>
  `<span class="astryx-icon" style="display:inline-block;width:16px;height:16px"><svg width="16" height="16" style="display:block">${
    path === ""
      ? ""
      : `<path d="${path}" fill="none" stroke="#ffffff" stroke-width="2"/>`
  }</svg></span>`;

export const banner = ({
  left = 16,
  path = CROSS,
  title = "visible",
}: {
  readonly left?: number;
  readonly path?: string;
  readonly title?: string;
}) =>
  `<div class="astryx-banner" style="box-sizing:border-box;display:flex;gap:8px;align-items:center;width:300px;padding:12px 16px 12px ${String(left)}px;background:#262626">
    <span style="visibility:${title}">Action failed</span>${icon(path)}
  </div>`;

export const button = (style: string, label = "") =>
  `<button class="astryx-button" style="display:block;width:140px;height:32px;margin:8px;padding:0;border:0;border-radius:10px;background:#f1f1f1;color:#121212;font:14px Arial;${style}">Save changes${label}</button>`;

export const badge = (style: string, words = "Active") =>
  `<span class="astryx-badge" style="display:inline-block;width:64px;padding:4px 8px;border-radius:9px;background:#323232;${style}"><span style="display:block;height:12px;line-height:12px;overflow:hidden;font-size:inherit">${words}</span></span>`;

export const popover = (style: string) =>
  `<button class="astryx-button" style="width:120px;height:32px;border:0;background:#2a2a2a;color:#fff">Saved</button>
  <div class="astryx-popover" style="position:absolute;width:200px;padding:12px;background:#262626;${style}">Saved prompts show here.</div>`;

export const link = (color: string) =>
  `<a style="color:#99c8ff;text-decoration:underline;text-decoration-color:${color};font-size:16px">the guide</a>`;

export const card = (color: string) =>
  `<div class="astryx-card" style="width:220px;padding:16px;border:1px solid ${color};background:#1b1b1b">Card title</div>`;

export const chart = (stroke: string) =>
  `<svg width="200" height="100"><path d="M10 80 L60 30 L120 60 L190 10" fill="none" stroke="${stroke}" stroke-width="3"/></svg>`;

export const area = (stop: string) =>
  `<svg width="200" height="100"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${stop}" stop-opacity="0.6"/><stop offset="100%" stop-color="#1b1b1b" stop-opacity="0"/></linearGradient></defs><path d="M10 90 L60 30 L120 60 L190 20 L190 90 Z" fill="url(#g)"/></svg>`;

export const slider = (z: number) =>
  `<div style="position:relative;z-index:0;width:220px;height:32px">
    <div class="astryx-slider-thumb" style="position:absolute;z-index:${String(z)};left:100px;top:6px;width:20px;height:20px;border-radius:10px;background:#f1f1f1"></div>
    <div class="astryx-slider-track" style="position:relative;top:14px;width:220px;height:4px;background:#525252"></div>
  </div>`;

export const canvas = (mark: string) =>
  `<canvas width="160" height="80" style="background:#1b1b1b"></canvas>
  <script>
    const context = document.querySelector("canvas").getContext("2d");
    context.fillStyle = "#5aa0f8"; context.fillRect(10, 10, 40, 40);
    context.fillStyle = "${mark}"; context.fillRect(90, 30, 16, 16);
  </script>`;

export const labels = (color: string) =>
  `<svg width="120" height="80"><text x="10" y="20" fill="${color}" font-size="12">20</text></svg>`;

const PHOTO = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="#e07b39"/><circle cx="32" cy="24" r="12" fill="#1f6f8b"/><rect x="12" y="40" width="40" height="24" fill="#2d8f4e"/></svg>',
)}`;

export const avatar = (style: string) =>
  `<div class="astryx-avatar" style="width:64px;height:64px"><img src="${PHOTO}" style="display:block;width:64px;height:64px;${style}"></div>`;

export const thumbnail = (fit: string) =>
  `<div class="astryx-thumbnail" style="width:128px;height:48px"><img src="${PHOTO}" style="display:block;width:128px;height:48px;object-fit:${fit}"></div>`;

export const bars = (isOver: boolean) => {
  const grid = `<line x1="0" y1="50" x2="200" y2="50" stroke="#878787" stroke-width="1" shape-rendering="crispEdges"/>`;
  const boxes = `<rect x="20" y="20" width="40" height="70" fill="#5aa0f8"/><rect x="100" y="30" width="40" height="60" fill="#5aa0f8"/>`;
  return `<svg width="200" height="100">${isOver ? boxes + grid : grid + boxes}</svg>`;
};

export const indented = (left: number) =>
  `<div style="padding-left:${String(left)}px">Hello</div>`;

export const block = (width: number) =>
  `<div class="astryx-card" style="width:${String(width)}px;height:20px;background:#525252"></div>`;

export const worded = (words: string) => `<div>${words}</div>`;

export const stroked = (attributes: string) =>
  `<svg width="200" height="60"><path d="M10 30 L190 30" fill="none" stroke="#5aa0f8" ${attributes}/></svg>`;

export const panel = (rule: string) =>
  `<div class="astryx-card" style="box-sizing:border-box;width:160px;height:48px;padding:12px;background:#262626;${rule}">Card title</div>`;

export const underlined = (rule: string) =>
  `<a style="color:#99c8ff;text-decoration:underline;font-size:16px;${rule}">the guide</a>`;

export const bar = (image: string) =>
  `<div class="astryx-card" style="width:120px;height:3px;background:${image}"></div>`;

export const swatch = (color: string) =>
  `<div class="astryx-card" style="width:120px;height:40px;background:${color}"></div>
  <svg width="120" height="60"><defs><linearGradient id="g"><stop offset="0%" stop-color="${color}"/><stop offset="100%" stop-color="#121212"/></linearGradient></defs><rect width="120" height="60" fill="url(#g)"/></svg>`;

export const input = (rule: string) =>
  `<style>::placeholder{${rule}}</style><input class="astryx-card" placeholder="Search" style="box-sizing:border-box;width:160px;height:32px;border:0;background:#262626;color:#ffffff;font:14px Arial">`;

export const joined = ({
  direction,
  second,
}: {
  readonly direction: "row" | "column";
  readonly second: string;
}) => {
  const card = (words: string, rule: string) =>
    `<div class="astryx-card" style="box-sizing:border-box;width:100px;height:32px;padding:7px 12px;border:1px solid #525252;background:#262626;${rule}">${words}</div>`;
  return `<div style="display:flex;flex-direction:${direction}">${card("One", "")}${card("Two", second)}</div>`;
};

const cells = (isPerCell: boolean) => {
  const rule = "border-bottom:1px solid #525252";
  const cell = (words: string) =>
    `<div style="width:80px;height:24px;${isPerCell ? rule : ""}">${words}</div>`;
  return `<div style="display:flex;width:240px;${isPerCell ? "" : rule}">${cell("One")}${cell("Two")}${cell("Three")}</div>`;
};

const touching = (shift: number) =>
  `<div style="position:relative;left:${String(shift)}px;display:flex">
    <div class="astryx-card" style="width:80px;height:40px;border:1px solid #525252;background:#262626">One</div>
    <div class="astryx-card" style="width:80px;height:40px;margin-left:-1px;border:1px solid #525252;background:#262626">Two</div>
  </div>`;

const squared = (rule: string) =>
  `<div class="astryx-card" style="box-sizing:border-box;width:160px;height:48px;${rule}">Card title</div>`;

/** A field 172.5px wide under a list that opened over it. */
export const covered = (list: string) => (ring: string) =>
  `<div class="astryx-selector" style="position:absolute;left:16px;top:60px;width:172.5px;height:32px;background:#262626;${ring}"></div>
  <div class="astryx-popover" style="position:absolute;left:16px;top:40px;width:172.5px;height:80px;background:#1b1b1b;${list}">Saved prompts</div>`;

const INSET_RING = "box-shadow:inset 0 0 0 1px";

/** The list leaves the field's left 1px, its ring, in sight. */
export const pastList = (color: string) =>
  covered("left:17px")(`${INSET_RING} ${color}`);

export const HARMLESS: readonly Pair[] = [
  pair(
    "a button moved 0.3px",
    (left: number) => button(`position:relative;left:${String(left)}px`),
    0,
    0.3,
  ),
  pair(
    "a badge turned 0.05 degrees",
    (turn: number) => badge(`transform:rotate(${String(turn)}deg)`),
    0,
    0.05,
  ),
  pair(
    "a popover at a half pixel",
    popover,
    "left:16px;top:60px",
    "left:16px;top:60.5px",
  ),
  pair(
    "one color written as rgb and oklch",
    swatch,
    "rgb(99, 102, 241)",
    "oklch(0.585 0.2041 277.12)",
  ),
  pair(
    "one color written as rgb and color-mix",
    swatch,
    "rgb(99, 102, 241)",
    "color-mix(in srgb, rgb(99, 102, 241) 50%, rgb(99, 102, 241))",
  ),
  pair("a border drawn by its cells", cells, false, true),
  pair("two boxes sharing an edge, moved 0.3px", touching, 0, 0.3),
  pair(
    "filter: brightness(1)",
    (filter: string) => button(`filter:${filter}`),
    "none",
    "brightness(1)",
  ),
  pair(
    "a zero-width space in a badge",
    (words: string) => badge("", words),
    "Active",
    "Act\u200Bive",
  ),
  pair(
    "will-change: transform",
    (hint: string) => button(`will-change:${hint}`),
    "auto",
    "transform",
  ),
  pair(
    "a border drawn as an inset outline",
    squared,
    "padding:12px;border:1px solid #525252",
    "padding:13px;outline:1px solid #525252;outline-offset:-1px",
  ),
  pair(
    "a rounded border drawn as an inset outline",
    squared,
    "border-radius:10px;padding:12px;border:1px solid #525252",
    "border-radius:10px;padding:13px;outline:1px solid #525252;outline-offset:-1px",
  ),
  pair(
    "a ring drawn as a shadow and as an outline",
    squared,
    "border-radius:10px;box-shadow:0 0 0 2px #878787",
    "border-radius:10px;outline:2px solid #878787",
  ),
  pair(
    "a list 0.5px wider than the field it covers",
    (width: number) =>
      covered(`width:${String(width)}px`)(`${INSET_RING} #525252`),
    172.5,
    173,
  ),
  pair(
    "a list 0.5px wider than the ringed field it covers",
    (width: number) =>
      covered(`width:${String(width)}px`)("outline:2px solid #f1f1f1"),
    172.5,
    173,
  ),
];
