export interface Pair {
  readonly name: string;
  readonly astryx: string;
  readonly port: string;
}

export interface Planted extends Pair {
  readonly expected: readonly string[];
}

const html = (body: string, css = "") => `<!doctype html>
<html><head><meta charset="utf-8"><style>
:root { color-scheme: dark; }
body { margin: 0; padding: 16px; background: #121212; color: #ffffff; font: 14px Arial, sans-serif; }
${css}
</style></head><body>${body}</body></html>`;

const pair = <A>(
  name: string,
  draw: (setting: A) => string,
  astryx: A,
  port: A,
): Pair => ({ name, astryx: html(draw(astryx)), port: html(draw(port)) });

const planted = (expected: readonly string[], made: Pair): Planted => ({
  ...made,
  expected,
});

const CROSS = "M2 2 L14 14 M14 2 L2 14";
const CHECK = "M2 8 L6 14 L14 2";

const icon = (path: string) =>
  `<span class="astryx-icon" style="display:inline-block;width:16px;height:16px"><svg width="16" height="16" style="display:block">${
    path === ""
      ? ""
      : `<path d="${path}" fill="none" stroke="#ffffff" stroke-width="2"/>`
  }</svg></span>`;

const banner = ({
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

const button = (style: string, label = "") =>
  `<button class="astryx-button" style="display:block;width:140px;height:32px;margin:8px;padding:0;border:0;border-radius:10px;background:#f1f1f1;color:#121212;font:14px Arial;${style}">Save changes${label}</button>`;

const badge = (style: string, words = "Active") =>
  `<span class="astryx-badge" style="display:inline-block;width:64px;padding:4px 8px;border-radius:9px;background:#323232;${style}"><span style="display:block;height:12px;line-height:12px;overflow:hidden;font-size:inherit">${words}</span></span>`;

const popover = (style: string) =>
  `<button class="astryx-button" style="width:120px;height:32px;border:0;background:#2a2a2a;color:#fff">Saved</button>
  <div class="astryx-popover" style="position:absolute;width:200px;padding:12px;background:#262626;${style}">Saved prompts show here.</div>`;

const link = (color: string) =>
  `<a style="color:#99c8ff;text-decoration:underline;text-decoration-color:${color};font-size:16px">the guide</a>`;

const card = (color: string) =>
  `<div class="astryx-card" style="width:220px;padding:16px;border:1px solid ${color};background:#1b1b1b">Card title</div>`;

const chart = (stroke: string) =>
  `<svg width="200" height="100"><path d="M10 80 L60 30 L120 60 L190 10" fill="none" stroke="${stroke}" stroke-width="3"/></svg>`;

const area = (stop: string) =>
  `<svg width="200" height="100"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${stop}" stop-opacity="0.6"/><stop offset="100%" stop-color="#1b1b1b" stop-opacity="0"/></linearGradient></defs><path d="M10 90 L60 30 L120 60 L190 20 L190 90 Z" fill="url(#g)"/></svg>`;

const slider = (z: number) =>
  `<div style="position:relative;z-index:0;width:220px;height:32px">
    <div class="astryx-slider-thumb" style="position:absolute;z-index:${String(z)};left:100px;top:6px;width:20px;height:20px;border-radius:10px;background:#f1f1f1"></div>
    <div class="astryx-slider-track" style="position:relative;top:14px;width:220px;height:4px;background:#525252"></div>
  </div>`;

const canvas = (mark: string) =>
  `<canvas width="160" height="80" style="background:#1b1b1b"></canvas>
  <script>
    const context = document.querySelector("canvas").getContext("2d");
    context.fillStyle = "#5aa0f8"; context.fillRect(10, 10, 40, 40);
    context.fillStyle = "${mark}"; context.fillRect(90, 30, 16, 16);
  </script>`;

const labels = (color: string) =>
  `<svg width="120" height="80"><text x="10" y="20" fill="${color}" font-size="12">20</text></svg>`;

const PHOTO = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="#e07b39"/><circle cx="32" cy="24" r="12" fill="#1f6f8b"/><rect x="12" y="40" width="40" height="24" fill="#2d8f4e"/></svg>',
)}`;

const avatar = (style: string) =>
  `<div class="astryx-avatar" style="width:64px;height:64px"><img src="${PHOTO}" style="display:block;width:64px;height:64px;${style}"></div>`;

const thumbnail = (fit: string) =>
  `<div class="astryx-thumbnail" style="width:128px;height:48px"><img src="${PHOTO}" style="display:block;width:128px;height:48px;object-fit:${fit}"></div>`;

const bars = (isOver: boolean) => {
  const grid = `<line x1="0" y1="50" x2="200" y2="50" stroke="#878787" stroke-width="1" shape-rendering="crispEdges"/>`;
  const boxes = `<rect x="20" y="20" width="40" height="70" fill="#5aa0f8"/><rect x="100" y="30" width="40" height="60" fill="#5aa0f8"/>`;
  return `<svg width="200" height="100">${isOver ? boxes + grid : grid + boxes}</svg>`;
};

const indented = (left: number) =>
  `<div style="padding-left:${String(left)}px">Hello</div>`;

const block = (width: number) =>
  `<div class="astryx-card" style="width:${String(width)}px;height:20px;background:#525252"></div>`;

const worded = (words: string) => `<div>${words}</div>`;

const stroked = (attributes: string) =>
  `<svg width="200" height="60"><path d="M10 30 L190 30" fill="none" stroke="#5aa0f8" ${attributes}/></svg>`;

const panel = (rule: string) =>
  `<div class="astryx-card" style="box-sizing:border-box;width:160px;height:48px;padding:12px;background:#262626;${rule}">Card title</div>`;

const underlined = (rule: string) =>
  `<a style="color:#99c8ff;text-decoration:underline;font-size:16px;${rule}">the guide</a>`;

const bar = (image: string) =>
  `<div class="astryx-card" style="width:120px;height:3px;background:${image}"></div>`;

const swatch = (color: string) =>
  `<div class="astryx-card" style="width:120px;height:40px;background:${color}"></div>
  <svg width="120" height="60"><defs><linearGradient id="g"><stop offset="0%" stop-color="${color}"/><stop offset="100%" stop-color="#121212"/></linearGradient></defs><rect width="120" height="60" fill="url(#g)"/></svg>`;

const input = (rule: string) =>
  `<style>::placeholder{${rule}}</style><input class="astryx-card" placeholder="Search" style="box-sizing:border-box;width:160px;height:32px;border:0;background:#262626;color:#ffffff;font:14px Arial">`;

export const PLANTED: readonly Planted[] = [
  planted(
    ['text "Action failed" and more: place'],
    pair("text and icon 4px right", banner, {}, { left: 20 }),
  ),
  planted(
    ['text "Save changes": color'],
    pair(
      "text in the secondary color",
      (color: string) => button(`color:${color}`),
      "#121212",
      "#5c5c5c",
    ),
  ),
  planted(
    ['button "Save changes": corner radius'],
    pair(
      "radius 6px, not 10px",
      (radius: number) => button(`border-radius:${String(radius)}px`),
      10,
      6,
    ),
  ),
  planted(
    ['text "Active": font size'],
    pair(
      "text 14px, not 12px",
      (size: number) => badge(`font-size:${String(size)}px`),
      12,
      14,
    ),
  ),
  planted(
    ["drawing in icon path: only Astryx draws it"],
    pair("icon not drawn", banner, {}, { path: "" }),
  ),
  planted(
    ["drawing in icon path: outline shape"],
    pair("a check mark for a cross", banner, {}, { path: CHECK }),
  ),
  planted(
    ['text "Action failed": only Astryx draws it'],
    pair("title hidden", banner, {}, { title: "hidden" }),
  ),
  planted(
    [
      'popover "Saved prompts show here.": only Astryx draws it',
      'popover "Saved prompts show here.": only the port draws it',
      'text "Saved prompts show here.": place',
    ],
    pair(
      "popover beside its trigger, not below",
      popover,
      "left:16px;top:60px",
      "left:150px;top:16px",
    ),
  ),
  planted(
    ['text "the guide": decoration color'],
    pair("a link's underline in red", link, "#99c8ff", "#ff0000"),
  ),
  planted(
    ['popover "Saved prompts show here.": shadow'],
    pair(
      "a shadow gone",
      popover,
      "left:16px;top:60px;box-shadow:0 4px 12px rgb(0 0 0 / 0.9);outline:1px solid #404040",
      "left:16px;top:60px;outline:1px solid #404040",
    ),
  ),
  planted(
    ['card "Card title": border'],
    pair("border transparent", card, "#525252", "transparent"),
  ),
  planted(
    ["drawing in path: stroke"],
    pair("a chart line in another color", chart, "#5aa0f8", "#4fb1a0"),
  ),
  planted(
    ["drawing in path: fill"],
    pair("a gradient stop in another color", area, "#5aa0f8", "#4fb1a0"),
  ),
  planted(
    ['button "Save changes": only Astryx draws it'],
    pair(
      "no hover fill",
      (fill: string) => button(`background:${fill};color:#ffffff`),
      "#323232",
      "transparent",
    ),
  ),
  planted(
    ['button "Save changes": outline'],
    pair(
      "focus ring in another color and width",
      (ring: string) => button(`outline:${ring};outline-offset:2px`),
      "2px solid #f1f1f1",
      "1px solid #99c8ff",
    ),
  ),
  planted(
    ["slider-thumb: pictures differ"],
    pair("thumb behind its track", slider, 1, -1),
  ),
  planted(
    ["canvas: pictures differ"],
    pair("a canvas mark in another color", canvas, "#5aa0f8", "#f85a5a"),
  ),
  planted(
    ['text "20": color'],
    pair("axis labels in the primary color", labels, "#9e9e9e", "#ffffff"),
  ),
  planted(
    ["avatar img: pictures differ"],
    pair(
      "a square photo, not a round one",
      avatar,
      "border-radius:32px",
      "border-radius:0",
    ),
  ),
  planted(
    ["avatar img: pictures differ"],
    pair("a photo at 40% opacity", avatar, "opacity:1", "opacity:0.4"),
  ),
  planted(
    ["thumbnail img: pictures differ"],
    pair("a photo filled, not covered", thumbnail, "cover", "fill"),
  ),
  planted(
    ["drawing in line: pictures differ"],
    pair("grid lines over a chart's bars", bars, false, true),
  ),
  planted(
    ['text "Hello": place'],
    pair("text 1px to the right", indented, 0, 1),
  ),
  planted(["card: size"], pair("a box 1px wider", block, 80, 81)),
  planted(
    ['text "Active": font weight'],
    pair(
      "text of weight 500",
      (weight: number) => badge(`font-weight:${String(weight)}`),
      400,
      500,
    ),
  ),
  planted(
    ["drawing in path: stroke width"],
    pair(
      "a chart line 3px wide",
      stroked,
      'stroke-width="2"',
      'stroke-width="3"',
    ),
  ),
  planted(
    ["drawing in path: dashes"],
    pair(
      "a chart line with longer dashes",
      stroked,
      'stroke-width="2" stroke-dasharray="4 4"',
      'stroke-width="2" stroke-dasharray="6 4"',
    ),
  ),
  planted(
    ['text "Hello world": words', 'text "world": only the port draws it'],
    pair("one italic word", worded, "Hello world", "Hello <i>world</i>"),
  ),
  planted(
    ['text "Hello world": italic'],
    pair("a line in italic", worded, "Hello world", "<i>Hello world</i>"),
  ),
  planted(
    ['card "Card title": border style'],
    pair(
      "a 1px border dashed",
      panel,
      "border:1px solid #878787",
      "border:1px dashed #878787",
    ),
  ),
  planted(
    ["line of card: border style"],
    pair(
      "a 1px bottom border dashed",
      panel,
      "border-bottom:1px solid #878787",
      "border-bottom:1px dashed #878787",
    ),
  ),
  planted(
    ['card "Card title": outline'],
    pair(
      "a 1px outline dashed",
      panel,
      "outline:1px solid #878787",
      "outline:1px dashed #878787",
    ),
  ),
  planted(
    ['button "Save changes": outline'],
    pair(
      "a focus ring 3px wide",
      (width: number) =>
        button(`outline:${String(width)}px solid #f1f1f1;outline-offset:1px`),
      2,
      3,
    ),
  ),
  planted(
    ['button "Save changes": outline'],
    pair(
      "a focus ring 2px out",
      (offset: number) =>
        button(`outline:2px solid #f1f1f1;outline-offset:${String(offset)}px`),
      1,
      2,
    ),
  ),
  planted(
    ['card "Card title": shadow'],
    pair(
      "a shadow ring spread 2px",
      panel,
      "box-shadow:0 0 0 1px #878787",
      "box-shadow:0 0 0 2px #878787",
    ),
  ),
  planted(
    ['card "Card title": border'],
    pair(
      "a border 2px wide",
      panel,
      "border:1px solid #878787",
      "border:2px solid #878787;padding:11px",
    ),
  ),
  planted(
    ['card "Card title": border', 'card "Card title": outline'],
    pair(
      "a 2px inset outline for a 1px border",
      panel,
      "border:1px solid #878787",
      "outline:2px solid #878787;outline-offset:-2px;padding:13px",
    ),
  ),
  planted(
    ["card: fill"],
    pair(
      "an underline drawn as a gradient in another color",
      (color: string) =>
        `<div class="astryx-card" style="width:120px;height:20px;background:linear-gradient(${color}, ${color}88) 0 100% / 100% 1px no-repeat"></div>`,
      "#99c8ff",
      "#f85a5a",
    ),
  ),
  planted(
    ["card: fill"],
    pair(
      "a dashed bar drawn flat",
      bar,
      "repeating-linear-gradient(90deg, #99c8ff 0 2px, transparent 2px 4px)",
      "#99c8ff",
    ),
  ),
  planted(
    ['text "the guide": decoration'],
    pair(
      "an underline 2px thick",
      underlined,
      "text-decoration-thickness:1px",
      "text-decoration-thickness:2px",
    ),
  ),
  planted(
    ['text "the guide": decoration'],
    pair(
      "an underline 2px off",
      underlined,
      "text-underline-offset:1px",
      "text-underline-offset:2px",
    ),
  ),
  planted(
    ["line of card: only the port draws it"],
    pair(
      "one side of a border dashed",
      panel,
      "border:1px solid #878787",
      "border:1px solid #878787;border-bottom-style:dashed",
    ),
  ),
  planted(
    ["line of card: only the port draws it"],
    pair(
      "a bottom border 1px thinner than the other sides",
      panel,
      "border:2px solid #878787",
      "border:2px solid #878787;border-bottom-width:1px;padding-bottom:13px",
    ),
  ),
  planted(
    ['text "the guide": decoration color'],
    pair(
      "an underline at 80% of the text's color",
      underlined,
      "text-decoration-color:currentColor",
      "text-decoration-color:rgb(153 200 255 / 0.8)",
    ),
  ),
  planted(
    ["card: fill"],
    pair(
      "a translucent gradient over another flat color",
      (under: string) =>
        swatch(`linear-gradient(90deg, #ffffff22, #ffffff00) ${under}`),
      "#262626",
      "#2e2e2e",
    ),
  ),
  planted(
    ['text "Search": italic'],
    pair("a placeholder in italic", input, "", "font-style:italic"),
  ),
  planted(
    ['text "Search": font weight'],
    pair("a heavier placeholder", input, "", "font-weight:500"),
  ),
];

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
];
