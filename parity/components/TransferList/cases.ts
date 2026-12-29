import type {
  TransferListBehaviorProps,
  TransferListLookProps,
} from "#astryx-effect/TransferList.ts";
import type { Case, Node } from "#parity/cases.ts";

type TransferListCaseProps = Omit<
  TransferListLookProps<never>,
  "announce" | "renderOption" | "xstyle" | "emptySearchText"
> & { readonly props: TransferListBehaviorProps };

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly TransferList: {
      readonly props: TransferListCaseProps;
      readonly children: readonly [];
    };
  }
}

const OPTIONS = [
  { value: "name", label: "Name", isTransferDisabled: true },
  { value: "email", label: "Email address" },
  { value: "status", label: "Status" },
  { value: "phone", label: "Phone", group: "Contact" },
  { value: "city", label: "City", group: "Contact" },
  { value: "plan", label: "Plan", group: "Billing" },
];

const WIDE = 700;
const NARROW = 360;

const list = ({
  props,
  ...look
}: Partial<TransferListCaseProps> = {}): Node => ({
  component: "TransferList",
  props: {
    label: "Table columns",
    options: OPTIONS,
    ...look,
    props: { value: ["name", "status"], ...props },
  },
  children: [],
});

const ORDERED = { value: ["name", "status"], reorderable: true };
const HOVERED_ROW = { pseudo: "hover", target: "Reorder Status" } as const;

export const cases: readonly Case[] = [
  {
    id: "transfer-list",
    width: WIDE,
    node: list({ description: "Shown in this order.", hasSearch: true }),
  },
  {
    id: "transfer-list-narrow",
    width: NARROW,
    node: list({ hasSearch: true, hasClear: true, hasSelectAll: true }),
  },
  {
    id: "transfer-list-hidden-label",
    width: WIDE,
    node: list({ isLabelHidden: true, hasClear: true, hasSelectAll: true }),
  },
  {
    id: "transfer-list-empty",
    width: WIDE,
    node: list({
      hasClear: true,
      hasSelectAll: true,
      options: OPTIONS.slice(1, 2),
      props: { value: [] },
      selectedLabel: "Shown",
      availableLabel: "Hidden",
      selectedEmptyText: "Every column is hidden",
    }),
  },
  {
    id: "transfer-list-empty-narrow",
    width: NARROW,
    node: list({
      options: OPTIONS.slice(1, 2),
      props: { value: ["email"] },
      hasSelectAll: true,
    }),
  },
  {
    id: "transfer-list-disabled",
    width: WIDE,
    node: list({
      hasSearch: true,
      hasClear: true,
      hasSelectAll: true,
      props: { value: ["name", "status"], disabled: true },
    }),
  },
  {
    id: "transfer-list-reorderable",
    width: WIDE,
    node: list({ props: ORDERED }),
  },
  {
    id: "transfer-list-reorderable-disabled",
    width: WIDE,
    node: list({ props: { ...ORDERED, disabled: true } }),
  },
  {
    id: "transfer-list-reorderable-start",
    width: WIDE,
    node: list({ props: ORDERED, handlePlacement: "start" }),
  },
  ...(["start", "end"] as const).map((handlePlacement) => ({
    id: `transfer-list-reorderable-adaptive-${handlePlacement}`,
    width: WIDE,
    node: list({
      props: ORDERED,
      handlePlacement,
      handleRevealBehavior: "adaptive",
    }),
    state: HOVERED_ROW,
  })),
  ...(["Remove Status", "Clear"] as const).map((target) => ({
    id: `transfer-list-focus-${target === "Clear" ? "clear" : "remove"}`,
    width: WIDE,
    node: list({ hasClear: true }),
    state: { pseudo: "focus-visible" as const, target },
  })),
];
