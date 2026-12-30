import type {
  SectionVariant,
  ToolbarDivider,
  ToolbarGap,
  ToolbarSize,
} from "#astryx-effect/Toolbar.ts";
import type { Case, Node } from "#parity/cases.ts";
import { ringRoom, STATES } from "#parity/shared/cases.ts";

/** A toolbar of secondary buttons, named by their labels, in each slot. */
interface ToolbarProps {
  readonly label: string;
  readonly start?: readonly string[] | undefined;
  readonly center?: readonly string[] | undefined;
  readonly end?: readonly string[] | undefined;
  readonly size?: ToolbarSize | undefined;
  readonly gap?: ToolbarGap | undefined;
  readonly variant?: SectionVariant | undefined;
  readonly dividers?: readonly ToolbarDivider[] | undefined;
  /** Astryx's `orientation`, the kit's `props.orientation` on the port. */
  readonly orientation?: "horizontal" | "vertical" | undefined;
}

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Toolbar: {
      readonly props: ToolbarProps;
      readonly children: readonly [];
    };
  }
}

const toolbar = (props: Partial<ToolbarProps> = {}): Node => ({
  component: "Toolbar",
  props: { label: "Image actions", start: ["Copy", "Move"], ...props },
  children: [],
});

export const cases: readonly Case[] = [
  { id: "toolbar-start", width: 400, node: toolbar() },
  {
    id: "toolbar-start-end",
    width: 400,
    node: toolbar({ end: ["Send"] }),
  },
  {
    id: "toolbar-three-lanes",
    width: 400,
    node: toolbar({ center: ["Edit"], end: ["Send"] }),
  },
  {
    id: "toolbar-end-only",
    width: 400,
    node: toolbar({ start: undefined, end: ["Send"] }),
  },
  ...([0, 2, 4] as const).map((gap) => ({
    id: `toolbar-gap-${String(gap)}`,
    width: 400,
    node: toolbar({ gap }),
  })),
  ...(["section", "muted"] as const).map((variant) => ({
    id: `toolbar-variant-${variant}`,
    width: 400,
    node: toolbar({ variant, dividers: ["top", "bottom"] }),
  })),
  ...(["sm", "lg"] as const).map((size) => ({
    id: `toolbar-size-${size}`,
    width: 400,
    node: toolbar({ size, end: ["Send"] }),
  })),
  ...([1, 3] as const).map((gap) => ({
    id: `toolbar-gap-${String(gap)}`,
    width: 400,
    node: toolbar({ gap }),
  })),
  {
    id: "toolbar-vertical",
    width: 400,
    node: toolbar({ orientation: "vertical", end: ["Send"] }),
  },
  {
    id: "toolbar-dividers-start-end",
    width: 400,
    node: toolbar({ variant: "section", dividers: ["start", "end"] }),
  },
  {
    id: "toolbar-transparent-dividers",
    width: 400,
    node: toolbar({ variant: "transparent", dividers: ["top", "bottom"] }),
  },
  ...STATES.map((pseudo) => ({
    // The first button is the toolbar's one tab stop.
    id: `toolbar-${pseudo}`,
    width: 400,
    node: ringRoom(toolbar()),
    state: { pseudo, target: "Copy" },
    ...(pseudo === "focus-visible" && {
      expectedDiff: {
        reason:
          "Astryx shows its arrow-key hint popover under a focused toolbar; the port leaves the hint out",
        differences: ['toolbar div "←": only Astryx draws it'],
      },
    }),
  })),
];
