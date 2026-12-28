import {
  colorStyles,
  sizeByTypeStyles,
  sizeStyles,
  weightStyles,
} from "@astryxdesign/core/Text/text.stylex";

import type {
  TextProps as PortTextProps,
  TextElement,
} from "#astryx-effect/Text.ts";
import type { Case, Child } from "#parity/cases.ts";
import { LONG, text, W } from "#parity/shared/cases.ts";

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Text: {
      // Without `xstyle`, which each host compiles on its own; any tag.
      readonly props: Omit<PortTextProps<TextElement>, "xstyle">;
      readonly children: readonly Child[];
    };
  }
}

const keys = <K extends string>(record: Readonly<Record<K, unknown>>) =>
  Object.keys(record) as K[];

// From Astryx's own style modules, so a value Astryx adds gets a case.
const TYPES = keys(sizeByTypeStyles);
const COLORS = keys(colorStyles);
const SIZES = keys(sizeStyles);
const WEIGHTS = keys(weightStyles);

export const cases: readonly Case[] = [
  {
    id: "text-capsize",
    width: W,
    node: text("The quick brown fox", { hasCapsize: true }),
  },
  {
    id: "text-capsize-clamped",
    width: 200,
    node: text(LONG, { hasCapsize: true, maxLines: 2 }),
  },
  ...TYPES.map((type) => ({
    id: `text-type-${type}`,
    width: W,
    node: text("The quick brown fox 0123", { type }),
  })),
  ...COLORS.map((color) => ({
    id: `text-color-${color}`,
    width: W,
    node: text("The quick brown fox", { color }),
  })),
  ...SIZES.map((size) => ({
    id: `text-size-${size}`,
    width: W,
    node: text("Size", { size }),
  })),
  ...WEIGHTS.map((weight) => ({
    id: `text-weight-${weight}`,
    width: W,
    node: text("Weight", { weight }),
  })),
  {
    id: "text-maxlines-1",
    width: 200,
    node: text(LONG, { maxLines: 1 }),
  },
  {
    id: "text-maxlines-2",
    width: 200,
    node: text(LONG, { maxLines: 2 }),
  },
  {
    id: "text-maxlines-1-break-word",
    width: 200,
    node: text(LONG, { maxLines: 1, wordBreak: "break-word" }),
  },
  ...(["center", "end"] as const).map((justify) => ({
    id: `text-justify-${justify}`,
    width: W,
    node: text("Justified", { justify, display: "block" }),
  })),
  {
    id: "text-strikethrough",
    width: W,
    node: text("Struck through", { hasStrikethrough: true }),
  },
  {
    id: "text-tabular-numbers",
    width: W,
    node: text("1111 8888", { hasTabularNumbers: true }),
  },
  {
    id: "text-balance",
    width: 200,
    node: text(LONG, { textWrap: "balance" }),
  },
  ...(["wrap", "nowrap", "pretty"] as const).map((textWrap) => ({
    id: `text-wrap-${textWrap}`,
    width: 200,
    node: text(LONG, { textWrap }),
  })),
  {
    id: "text-word-break-all",
    width: 200,
    node: text(LONG, { wordBreak: "break-all" }),
  },
  {
    id: "text-display-block",
    width: W,
    node: text("A block", { display: "block" }),
  },
  ...(["div", "label", "h1", "h2", "h3"] as const).map((as) => ({
    id: `text-as-${as}`,
    width: W,
    node: text(`As ${as}`, {
      as,
      type: as.startsWith("h") ? "display-2" : "body",
    }),
  })),
  {
    id: "text-as-p",
    width: W,
    node: text("A paragraph", { as: "p", type: "large" }),
  },
];
