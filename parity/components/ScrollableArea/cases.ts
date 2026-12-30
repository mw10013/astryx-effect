import type { ScrollableAreaProps as PortScrollableAreaProps } from "#astryx-effect/ScrollableArea.ts";
import type { Case, Child, Node } from "#parity/cases.ts";
import { W } from "#parity/shared/cases.ts";

// Without `xstyle`, which each host compiles on its own.
type ScrollableAreaProps = Omit<PortScrollableAreaProps, "xstyle">;

/** Numbered lines of text, each on one line when `nowrap`. */
interface ScrollableAreaLinesProps {
  readonly count: number;
  readonly nowrap?: boolean | undefined;
}

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly ScrollableArea: {
      readonly props: ScrollableAreaProps;
      readonly children: readonly Child[];
    };
    readonly ScrollableAreaLines: {
      readonly props: ScrollableAreaLinesProps;
      readonly children: readonly [];
    };
  }
}

const scrollableArea = (
  props: ScrollableAreaProps,
  ...children: Child[]
): Node => ({ component: "ScrollableArea", props, children });

const lines = (count: number, nowrap?: boolean): Node => ({
  component: "ScrollableAreaLines",
  props: { count, nowrap },
  children: [],
});

const card = (...children: Child[]): Node => ({
  component: "Card",
  props: { padding: 4 },
  children,
});

const LABEL = "Activity history";

/** Each case whose content overflows shows the kit's scrollbar. */
const DRAWN_SCROLLBAR = {
  reason:
    "The kit hides the native scrollbar and the port draws a thumb for it; Astryx keeps the native one, which the parity browser hides.",
  differences: ["scrollable-area div: only the port draws it"],
} as const;

export const cases: readonly Case[] = [
  {
    id: "scrollable-area-fits",
    width: W,
    node: scrollableArea({ label: LABEL, height: 160 }, lines(3)),
  },
  {
    id: "scrollable-area-block",
    width: W,
    node: scrollableArea({ label: LABEL, height: 160 }, lines(20)),
    expectedDiff: DRAWN_SCROLLBAR,
  },
  {
    id: "scrollable-area-inline",
    width: W,
    node: scrollableArea(
      { label: LABEL, axis: "inline", width: 200 },
      lines(3, true),
    ),
    expectedDiff: DRAWN_SCROLLBAR,
  },
  {
    id: "scrollable-area-both",
    width: W,
    node: scrollableArea(
      { label: LABEL, axis: "both", height: 160 },
      lines(20, true),
    ),
    expectedDiff: DRAWN_SCROLLBAR,
  },
  {
    id: "scrollable-area-sizes",
    width: W,
    node: scrollableArea(
      { label: LABEL, width: "80%", maxWidth: 200, minHeight: 120 },
      lines(2),
    ),
  },
  {
    id: "scrollable-area-padding",
    width: W,
    node: scrollableArea({ label: LABEL, height: 160, padding: 4 }, lines(20)),
    expectedDiff: DRAWN_SCROLLBAR,
  },
  {
    id: "scrollable-area-padding-edges",
    width: W,
    node: scrollableArea(
      {
        label: LABEL,
        height: 160,
        padding: 2,
        paddingInline: 6,
        paddingBlockStart: 1,
        paddingBlockEnd: 8,
      },
      lines(4),
    ),
    expectedDiff: DRAWN_SCROLLBAR,
  },
  {
    id: "scrollable-area-full-bleed",
    width: W,
    node: card(
      scrollableArea(
        { label: LABEL, height: 120, isFullBleed: true, padding: 4 },
        lines(20),
      ),
    ),
    expectedDiff: DRAWN_SCROLLBAR,
  },
  {
    id: "scrollable-area-role-region",
    width: W,
    node: scrollableArea(
      { label: LABEL, height: 160, role: "region" },
      lines(3),
    ),
  },
  {
    id: "scrollable-area-overscroll-contain",
    width: W,
    node: scrollableArea(
      { label: LABEL, height: 160, overscroll: "contain" },
      lines(3),
    ),
  },
  {
    id: "scrollable-area-padding-inline-edges",
    width: W,
    node: scrollableArea(
      {
        label: LABEL,
        height: 160,
        paddingInlineStart: 8,
        paddingInlineEnd: 1,
      },
      lines(3),
    ),
  },
];
