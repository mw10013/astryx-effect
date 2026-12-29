import type {
  ListInputBehaviorProps,
  ListInputLookProps,
} from "#astryx-effect/ListInput.ts";
import type { Case, Node } from "#parity/cases.ts";

export interface Guest {
  readonly id: string;
  readonly name: string;
  readonly email: string;
}

type ListInputCaseProps = Omit<
  ListInputLookProps<Guest, never>,
  "value" | "getItemKey" | "columns" | "getItemStatus" | "xstyle"
> & {
  readonly value: readonly Guest[];
  /** A pixel-wide first column and a weighted second one. */
  readonly isSized?: boolean;
  /** The status of the second guest. */
  readonly itemStatus?: {
    readonly type: "error" | "warning";
    readonly message: string;
  };
  readonly props?: ListInputBehaviorProps;
};

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly ListInput: {
      readonly props: ListInputCaseProps;
      readonly children: readonly [];
    };
  }
}

const GUESTS: readonly Guest[] = [
  { id: "ada", name: "Ada Lovelace", email: "ada@example.com" },
  { id: "alan", name: "Alan Turing", email: "alan@example.com" },
  { id: "grace", name: "Grace Hopper", email: "" },
];

const WIDE = 800;
const NARROW = 360;

const list = (props: Partial<ListInputCaseProps> = {}): Node => ({
  component: "ListInput",
  props: { label: "Guests", itemName: "guest", value: GUESTS, ...props },
  children: [],
});

const ORDERED = { reorderable: true };
const hover = (target: string) => ({ pseudo: "hover" as const, target });

export const cases: readonly Case[] = [
  {
    id: "list-input",
    width: WIDE,
    node: list({ description: "Everyone on the invitation." }),
  },
  { id: "list-input-narrow", width: NARROW, node: list() },
  {
    id: "list-input-sized",
    width: WIDE,
    node: list({ isSized: true, isRequired: true }),
  },
  {
    id: "list-input-hover",
    width: WIDE,
    node: list(),
    state: hover("Remove guest 2"),
  },
  ...[WIDE, NARROW].map((width) => ({
    id: `list-input-empty-${String(width)}`,
    width,
    node: list({ value: [], isOptional: true }),
  })),
  {
    id: "list-input-disabled",
    width: WIDE,
    node: list({ props: { disabled: true } }),
  },
  {
    id: "list-input-full",
    width: WIDE,
    node: list({ maxItems: 3, isLabelHidden: true }),
  },
  {
    id: "list-input-loading",
    width: WIDE,
    node: list({ isLoading: true }),
  },
  {
    id: "list-input-status",
    width: WIDE,
    node: list({ status: { type: "warning", message: "Two seats left." } }),
  },
  ...[WIDE, NARROW].flatMap((width) =>
    ([undefined, "start"] as const).map((handlePlacement) => ({
      id: `list-input-item-status-${handlePlacement ?? "plain"}-${String(width)}`,
      width,
      node: list({
        itemStatus: { type: "error", message: "Alan is listed twice." },
        ...(handlePlacement !== undefined && {
          handlePlacement,
          handleRevealBehavior: "always",
          props: ORDERED,
        }),
      }),
    })),
  ),
  ...(["start", "end"] as const).flatMap((handlePlacement) => [
    ...[WIDE, NARROW].map((width) => ({
      id: `list-input-reorderable-${handlePlacement}-${String(width)}`,
      width,
      node: list({
        handlePlacement,
        handleRevealBehavior: "always",
        props: ORDERED,
      }),
    })),
    {
      id: `list-input-reorderable-${handlePlacement}-adaptive`,
      width: WIDE,
      node: list({ handlePlacement, props: ORDERED }),
      state: hover("Reorder guest 2"),
    },
  ]),
];
