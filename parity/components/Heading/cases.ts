import {
  colorStyles,
  sizeByLevelStyles,
  sizeByTypeStyles,
  textWrapStyles,
  weightStyles,
} from "@astryxdesign/core/Text/text.stylex";

import type {
  HeadingLevel,
  HeadingProps as PortHeadingProps,
} from "#astryx-effect/Heading.ts";
import type { Case, Node, NodeOf } from "#parity/cases.ts";
import { LONG, vstack, W } from "#parity/shared/cases.ts";

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Heading: {
      // Without `xstyle`, which each host compiles on its own.
      readonly props: Omit<PortHeadingProps, "xstyle">;
      readonly children: readonly string[];
    };
  }
}

const keys = <K extends string>(record: Readonly<Record<K, unknown>>) =>
  Object.keys(record) as K[];

// From Astryx's own style modules, so a value Astryx adds gets a case.
const LEVELS = keys(sizeByLevelStyles).map(Number) as HeadingLevel[];
const DISPLAY_TYPES = keys(sizeByTypeStyles).filter((type) =>
  type.startsWith("display-"),
) as ("display-1" | "display-2" | "display-3")[];
const COLORS = keys(colorStyles);
const WEIGHTS = keys(weightStyles);
const TEXT_WRAPS = keys(textWrapStyles);

/** A word wider than the case, so the break shows. */
const UNBROKEN = "Supercalifragilisticexpialidocious and more";

const heading = (
  children: string,
  props: NodeOf<"Heading">["props"],
): Node => ({ component: "Heading", props, children: [children] });

export const cases: readonly Case[] = [
  ...LEVELS.map((level) => ({
    id: `heading-level-${String(level)}`,
    width: W,
    node: heading("The quick brown fox", { level }),
  })),
  ...DISPLAY_TYPES.map((type) => ({
    id: `heading-type-${type}`,
    width: 480,
    node: heading("Display", { level: 1, type }),
  })),
  ...COLORS.map((color) => ({
    id: `heading-color-${color}`,
    width: W,
    node: heading("The quick brown fox", { level: 3, color }),
  })),
  ...WEIGHTS.map((weight) => ({
    id: `heading-weight-${weight}`,
    width: W,
    node: heading("Weight", { level: 2, weight }),
  })),
  {
    id: "heading-accessibility-level",
    width: W,
    node: heading("Sidebar section", { level: 4, accessibilityLevel: 3 }),
  },
  {
    id: "heading-display-inline",
    width: W,
    node: heading("Inline", { level: 2, display: "inline" }),
  },
  {
    id: "heading-maxlines-1",
    width: 200,
    node: heading(LONG, { level: 2, maxLines: 1 }),
  },
  {
    id: "heading-maxlines-2",
    width: 200,
    node: heading(LONG, { level: 2, maxLines: 2 }),
  },
  ...(["above", "below"] as const).map((hasTruncateTooltip) => ({
    // A hover shows the whole text.
    id: `heading-truncate-tooltip-${hasTruncateTooltip}`,
    width: 400,
    node: vstack(
      { padding: 10, hAlign: "start" },
      {
        component: "VStack",
        props: { width: 200 },
        children: [
          heading(LONG, { level: 2, maxLines: 1, hasTruncateTooltip }),
        ],
      },
    ),
    state: { pointer: { x: 80, y: 52 }, opensPopover: true },
  })),
  ...(["center", "end"] as const).map((justify) => ({
    id: `heading-justify-${justify}`,
    width: W,
    node: heading("Justified", { level: 3, justify }),
  })),
  // Applies under `maxLines`, whose default break is `break-all` at one
  // line and `break-word` beyond it, so each case draws the other one.
  {
    id: "heading-word-break-break-word",
    width: 200,
    node: heading(UNBROKEN, { level: 3, maxLines: 1, wordBreak: "break-word" }),
  },
  {
    id: "heading-word-break-break-all",
    width: 200,
    node: heading(UNBROKEN, { level: 3, maxLines: 2, wordBreak: "break-all" }),
  },
  ...TEXT_WRAPS.filter((textWrap) => textWrap !== "balance").map(
    (textWrap) => ({
      id: `heading-text-wrap-${textWrap}`,
      width: 200,
      node: heading(LONG, { level: 3, textWrap }),
    }),
  ),
  {
    id: "heading-balance",
    width: 200,
    node: heading(LONG, { level: 3, textWrap: "balance" }),
  },
  {
    id: "heading-capsize",
    width: W,
    node: heading("Capsize", { level: 2, hasCapsize: true }),
  },
  {
    id: "heading-strikethrough",
    width: W,
    node: heading("Struck through", { level: 3, hasStrikethrough: true }),
  },
];
