import { Compass as CompassSvg, Folder as FolderSvg } from "lucide-static";

import { type Glyph, svg } from "#astryx-effect/glyph.ts";
import type {
  TabListEdge,
  TabListLookProps,
  TabListSize,
  TabLookProps,
} from "#astryx-effect/TabList.ts";
import type { Case, Node, NodeOf } from "#parity/cases.ts";
import { ringRoom, STATES, W } from "#parity/shared/cases.ts";

const Compass = svg(CompassSvg);
const Folder = svg(FolderSvg);

/** The selected tab's `value`, which the kit's `props.value` holds. */
type TabListProps = Omit<TabListLookProps, "xstyle"> & {
  readonly value: string;
};

// A Lucide icon, which each host draws as its Icon at `sm`; `endContent`
// as text in a span; the kit's `disabled`, Astryx's `isDisabled`.
type TabProps = Omit<
  TabLookProps<never>,
  "xstyle" | "icon" | "selectedIcon" | "endContent"
> & {
  readonly value: string;
  readonly disabled?: boolean | undefined;
  readonly icon?: Glyph | undefined;
  readonly selectedIcon?: Glyph | undefined;
  readonly endContent?: string | undefined;
};

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly TabList: {
      readonly props: TabListProps;
      readonly children: readonly NodeOf<"Tab">[];
    };
    readonly Tab: {
      readonly props: TabProps;
      readonly children: readonly [];
    };
  }
}

const TAB_LIST_SIZES = [
  "sm",
  "md",
  "lg",
] as const satisfies readonly TabListSize[];

const TAB_LIST_EDGES = [
  "padded",
  "outset",
  "outsetStart",
  "outsetEnd",
  "bleed",
] as const satisfies readonly TabListEdge[];

const tabList = (
  props: Partial<TabListProps> = {},
  ...tabs: TabProps[]
): Node => ({
  component: "TabList",
  props: { value: "left", "aria-label": "Panes", ...props },
  children: (tabs.length > 0
    ? tabs
    : [
        { value: "left", label: "A · stash" },
        { value: "right", label: "B · review" },
      ]
  ).map((tab) => ({ component: "Tab", props: tab, children: [] })),
});

const SCROLL_AFFORDANCES = {
  reason:
    "Astryx fades the strip's end and draws a scroll button over it, measured in React; the port leaves out both",
} as const;

export const cases: readonly Case[] = [
  ...TAB_LIST_SIZES.map((size) => ({
    id: `tab-list-${size}`,
    width: W,
    node: tabList({ size }),
  })),
  {
    id: "tab-list-fill",
    width: W,
    node: tabList({ layout: "fill" }),
  },
  {
    id: "tab-list-divider",
    width: W,
    node: tabList({ hasDivider: true }),
  },
  {
    id: "tab-list-icons",
    width: W,
    node: tabList(
      {},
      { value: "left", label: "A", icon: Folder },
      { value: "right", label: "Explore", icon: Compass, isLabelHidden: true },
    ),
  },
  ...TAB_LIST_EDGES.map((edge): Case => ({
    // The card's padding is what the edge tabs move into.
    id: `tab-list-edge-${edge}`,
    width: W,
    node: {
      component: "Card",
      props: { padding: 4 },
      children: [tabList({ edge, hasDivider: true })],
    },
  })),
  {
    id: "tab-list-overflow-visible",
    width: 160,
    node: tabList(
      { overflow: "visible" },
      { value: "left", label: "A · alicia-orig-002" },
      { value: "right", label: "B · clogs-001" },
    ),
  },
  {
    id: "tab-list-selected-icon",
    width: W,
    node: tabList(
      {},
      { value: "left", label: "A", icon: Folder, selectedIcon: Compass },
      { value: "right", label: "B", icon: Folder, selectedIcon: Compass },
    ),
  },
  {
    id: "tab-list-end-content",
    width: W,
    node: tabList(
      {},
      { value: "left", label: "Inbox", endContent: "12" },
      { value: "right", label: "Sent", endContent: "3" },
    ),
  },
  {
    id: "tab-list-disabled-tab",
    width: W,
    node: tabList(
      {},
      { value: "left", label: "A · stash" },
      { value: "right", label: "B · review", disabled: true },
    ),
  },
  {
    // A strip narrower than its tabs scrolls; the selected tab starts it.
    id: "tab-list-overflow",
    width: 160,
    node: tabList(
      {},
      { value: "left", label: "A · alicia-orig-002" },
      { value: "right", label: "B · clogs-001" },
    ),
    expectedDiff: SCROLL_AFFORDANCES,
  },
  {
    id: "tab-list-overflow-scroll",
    width: 160,
    node: tabList(
      { overflow: "scroll" },
      { value: "left", label: "A · alicia-orig-002" },
      { value: "right", label: "B · clogs-001" },
    ),
    expectedDiff: SCROLL_AFFORDANCES,
  },
  ...STATES.map((pseudo) => ({
    // Focus lands on the selected tab, the strip's one tab stop; a pointer
    // presses one that is not selected.
    id: `tab-list-${pseudo}`,
    width: W,
    node: ringRoom(tabList()),
    state: {
      pseudo,
      target: pseudo === "focus-visible" ? "A · stash" : "B · review",
    },
  })),
];
