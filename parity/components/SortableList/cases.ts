import type {
  SortableHandlePlacement,
  SortableHandleRevealBehavior,
  SortableListLookProps,
} from "#astryx-effect/SortableList.ts";
import type { Case, Node } from "#parity/cases.ts";
import { STATES, W } from "#parity/shared/cases.ts";

interface Row {
  readonly label: string;
  readonly description?: string | undefined;
  readonly endContent?: string | undefined;
  readonly align?: "center" | "start" | "first-line" | undefined;
  readonly isDisabled?: boolean | undefined;
}

type SortableListProps = Pick<
  SortableListLookProps<never>,
  "density" | "edge" | "hasDividers" | "listStyle" | "start"
> & {
  readonly header?: string | undefined;
  readonly handlePlacement?: SortableHandlePlacement | undefined;
  readonly handleRevealBehavior?: SortableHandleRevealBehavior | undefined;
  readonly rows: readonly Row[];
};

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly SortableList: {
      readonly props: SortableListProps;
      readonly children: readonly [];
    };
  }
}

const ROWS: readonly Row[] = [
  { label: "Inbox", description: "12 unread" },
  { label: "Drafts", endContent: "2" },
  { label: "Archive" },
];

const list = (props: Partial<SortableListProps> = {}): Node => ({
  component: "SortableList",
  props: { rows: ROWS, ...props },
  children: [],
});

const DISABLED: readonly Row[] = ROWS.map((row) => ({
  ...row,
  isDisabled: row.label !== "Inbox",
}));

const ALIGNED: readonly Row[] = (["start", "first-line"] as const).flatMap(
  (align) => [
    { label: `Plain ${align}`, description: "A second line", align },
    {
      label: `Slot ${align}`,
      description: "A second line",
      endContent: "End",
      align,
    },
  ],
);

const adaptive = (props: Partial<SortableListProps> = {}) =>
  list({ handleRevealBehavior: "adaptive", ...props });

const HOVERED_ROW = { pseudo: "hover", target: "Reorder Drafts" } as const;

export const cases: readonly Case[] = [
  ...(["compact", "balanced", "spacious"] as const).map((density) => ({
    id: `sortable-list-density-${density}`,
    width: W,
    node: list({ density }),
  })),
  {
    id: "sortable-list-dividers-header",
    width: W,
    node: list({ hasDividers: true, header: "Mailboxes" }),
  },
  {
    id: "sortable-list-decimal",
    width: W,
    node: list({ listStyle: "decimal" }),
  },
  ...(["flush", "outset", "bleed"] as const).map((edge) => ({
    id: `sortable-list-edge-${edge}`,
    width: W,
    node: {
      component: "Card",
      props: {},
      children: [list({ edge, hasDividers: true })],
    } satisfies Node,
  })),
  {
    id: "sortable-list-handle-start",
    width: W,
    node: list({ handlePlacement: "start" }),
  },
  { id: "sortable-list-align", width: W, node: list({ rows: ALIGNED }) },
  { id: "sortable-list-disabled", width: W, node: list({ rows: DISABLED }) },
  ...STATES.map((pseudo) => ({
    id: `sortable-list-handle-${pseudo}`,
    width: W,
    node: list(),
    state: { pseudo, target: "Reorder Drafts" },
  })),
  { id: "sortable-list-adaptive", width: W, node: adaptive() },
  ...STATES.map((pseudo) => ({
    id: `sortable-list-adaptive-${pseudo}`,
    width: W,
    node: adaptive(),
    state: { pseudo, target: "Reorder Drafts" },
  })),
  {
    id: "sortable-list-adaptive-start",
    width: W,
    node: adaptive({ handlePlacement: "start", density: "spacious" }),
    state: HOVERED_ROW,
  },
  {
    id: "sortable-list-adaptive-start-decimal",
    width: W,
    node: adaptive({ handlePlacement: "start", listStyle: "decimal" }),
    state: HOVERED_ROW,
  },
  ...(["padded", "flush", "outset", "bleed"] as const).map((edge) => ({
    id: `sortable-list-adaptive-edge-${edge}`,
    width: W,
    node: {
      component: "Card",
      props: {},
      children: [adaptive({ edge })],
    } satisfies Node,
    state: HOVERED_ROW,
  })),
];
