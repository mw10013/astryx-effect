import type {
  SectionVariant,
  ToolbarDivider,
  ToolbarGap,
  ToolbarSize,
} from "#astryx-effect/Toolbar.ts";
import type { Case, Node } from "#parity/cases.ts";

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
];
