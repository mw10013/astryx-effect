import type {
  CenterAxis,
  CenterProps as PortCenterProps,
} from "#astryx-effect/Center.ts";
import type { Case, Child, Node } from "#parity/cases.ts";
import { text, W } from "#parity/shared/cases.ts";

// Without `xstyle`, which each host compiles on its own.
type CenterProps = Omit<PortCenterProps, "xstyle">;

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Center: {
      readonly props: CenterProps;
      readonly children: readonly Child[];
    };
  }
}

const center = (props: CenterProps, ...children: Child[]): Node => ({
  component: "Center",
  props,
  children,
});

const AXES = [
  "both",
  "horizontal",
  "vertical",
] as const satisfies readonly CenterAxis[];

export const cases: readonly Case[] = [
  {
    id: "center-padding-in-card",
    width: W,
    node: {
      component: "Card",
      props: { padding: 6 },
      children: [
        center(
          { axis: "vertical", padding: 2 },
          {
            component: "Divider",
            props: { isFullBleed: true, variant: "strong", label: "Label" },
            children: [],
          },
        ),
      ],
    },
  },
  ...AXES.map((axis) => ({
    id: `center-axis-${axis}`,
    width: W,
    node: center({ axis, height: 120 }, text("Centered")),
  })),
  {
    id: "center-sizes",
    width: W,
    node: center(
      { width: "80%", maxWidth: 200, minHeight: 96 },
      text("Width 80%, at most 200px"),
    ),
  },
  {
    id: "center-padding",
    width: W,
    node: center(
      { padding: 6, paddingBlockEnd: 10, paddingInline: 2 },
      text("Padded"),
    ),
  },
  {
    id: "center-padding-sides",
    width: W,
    node: center(
      { paddingInlineStart: 10, paddingInlineEnd: 2, paddingBlockStart: 8 },
      text("Padded on three sides"),
    ),
  },
  {
    id: "center-inline",
    width: W,
    node: center({ isInline: true, width: 96, height: 48 }, text("Inline")),
  },
];
