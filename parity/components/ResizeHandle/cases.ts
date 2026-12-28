import type { ResizeHandleLookProps } from "#astryx-effect/ResizeHandle.ts";
import type { Case, Node } from "#parity/cases.ts";

/** The region's options, which both sides name alike but for the size. */
export interface RegionProps {
  readonly size: number;
  readonly minSize?: number | undefined;
  readonly maxSize?: number | undefined;
  readonly collapsible?: boolean | undefined;
  readonly collapsed?: boolean | undefined;
}

export interface ResizeHandleProps {
  /**
   * `boxes`, the default, draws the handle between two boxes; `start` and
   * `end` beside a `LayoutPanel` in that slot of a `Layout`.
   */
  readonly place?: "boxes" | "start" | "end" | undefined;
  readonly region: RegionProps;
  readonly handle: Omit<
    ResizeHandleLookProps<never>,
    "resizable" | "children" | "xstyle"
  >;
  /** A custom grip in place of the pill. */
  readonly grip?: string | undefined;
}

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly ResizeHandle: {
      readonly props: ResizeHandleProps;
      readonly children: readonly [];
    };
  }
}

const W = 480;
const SIZE = 200;
/** The pointer beside the line of a handle between two boxes. */
const AT_HANDLE = { pointer: { x: SIZE + 3, y: 30 } } as const;

const handle = (
  look: ResizeHandleProps["handle"] = {},
  props: Partial<ResizeHandleProps> = {},
): Node => ({
  component: "ResizeHandle",
  props: { region: { size: SIZE }, handle: look, ...props },
  children: [],
});

const DIRECTIONS = ["horizontal", "vertical"] as const;

export const cases: readonly Case[] = [
  ...DIRECTIONS.flatMap((direction): readonly Case[] => {
    const region = { size: direction === "vertical" ? 80 : SIZE };
    return [
      {
        id: `resize-handle-${direction}`,
        width: W,
        node: handle({ direction }, { region }),
      },
      {
        id: `resize-handle-${direction}-divider`,
        width: W,
        node: handle({ direction, hasDivider: true }, { region }),
      },
      {
        id: `resize-handle-${direction}-overlay`,
        width: W,
        node: handle({ direction, position: "overlay" }, { region }),
      },
      {
        id: `resize-handle-${direction}-reversed`,
        width: W,
        node: handle(
          { direction, hasDivider: true, isReversed: true },
          { region },
        ),
      },
      ...(["start", "center", "end"] as const).map((pillPlacement) => ({
        id: `resize-handle-${direction}-pill-${pillPlacement}`,
        width: W,
        node: handle(
          { direction, hasDivider: true, pillPlacement },
          { region },
        ),
      })),
    ];
  }),
  {
    id: "resize-handle-hidden-pill",
    width: W,
    node: handle({ isAlwaysVisible: false }),
  },
  {
    id: "resize-handle-hidden-pill-hover",
    width: W,
    node: handle({ isAlwaysVisible: false }),
    state: AT_HANDLE,
  },
  {
    id: "resize-handle-disabled",
    width: W,
    node: handle({ hasDivider: true, isDisabled: true }),
  },
  {
    id: "resize-handle-collapsed",
    width: W,
    node: handle(
      { hasDivider: true },
      { region: { size: SIZE, collapsible: true, collapsed: true } },
    ),
  },
  {
    id: "resize-handle-children",
    width: W,
    node: handle({ hasDivider: true }, { grip: "::" }),
  },
  {
    id: "resize-handle-layout-start",
    width: W,
    node: handle({ hasDivider: true }, { place: "start" }),
  },
  {
    id: "resize-handle-layout-end",
    width: W,
    node: handle({ isReversed: true }, { place: "end" }),
  },
  {
    id: "resize-handle-layout-bounds",
    width: W,
    node: handle(
      { isReversed: true, hasDivider: true },
      { place: "end", region: { size: 400, minSize: 120, maxSize: 240 } },
    ),
  },
  {
    id: "resize-handle-layout-collapsed",
    width: W,
    node: handle(
      { isReversed: true, hasDivider: true },
      {
        place: "end",
        region: { size: SIZE, collapsible: true, collapsed: true },
      },
    ),
  },
];
