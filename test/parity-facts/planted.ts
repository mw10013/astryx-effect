import {
  area,
  avatar,
  badge,
  banner,
  bar,
  bars,
  block,
  button,
  canvas,
  card,
  chart,
  CHECK,
  covered,
  indented,
  input,
  joined,
  labels,
  link,
  pair,
  type Pair,
  panel,
  pastList,
  popover,
  slider,
  stroked,
  swatch,
  thumbnail,
  underlined,
  worded,
} from "./fixtures.ts";

interface Planted extends Pair {
  readonly expected: readonly string[];
}

const planted = (expected: readonly string[], made: Pair): Planted => ({
  ...made,
  expected,
});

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
  planted(
    ['card "Two": border'],
    pair(
      "a joined box keeping its left border",
      joined,
      { direction: "row", second: "border-left:0;padding-left:13px" },
      { direction: "row", second: "" },
    ),
  ),
  planted(
    ['card "Two": border'],
    pair(
      "a stacked box without its top border",
      joined,
      { direction: "column", second: "" },
      { direction: "column", second: "border-top:0;padding-top:8px" },
    ),
  ),
  planted(
    ["selector: only Astryx draws it"],
    pair("no ring on a covered field", covered(""), "outline:solid", ""),
  ),
  planted(
    ["selector: shadow"],
    pair("a ring 1px past a list", pastList, "#f1f1f1", "#5aa0f8"),
  ),
];
