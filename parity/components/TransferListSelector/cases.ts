import type { TransferListSelectorOptions } from "#astryx-effect/TransferListSelector.ts";
import type { Case, CaseState, Node } from "#parity/cases.ts";
import { vstack } from "#parity/shared/cases.ts";

type SelectorProps = Omit<
  TransferListSelectorOptions<never>,
  | "announce"
  | "containerXstyle"
  | "controlXstyle"
  | "emptySearchText"
  | "key"
  | "onEmit"
  | "renderOption"
  | "triggerLabel"
> & { readonly triggerLabel?: string | undefined };

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly TransferListSelector: {
      readonly props: SelectorProps;
      readonly children: readonly [];
    };
  }
}

const OPTIONS = [
  { value: "name", label: "Name" },
  { value: "email", label: "Email address" },
  { value: "status", label: "Status" },
  { value: "phone", label: "Phone", group: "Contact" },
];

const selector = (props: Partial<SelectorProps> = {}): Node => ({
  component: "TransferListSelector",
  props: {
    label: "Columns",
    options: OPTIONS,
    props: { value: ["name", "status"] },
    ...props,
  },
  children: [],
});

const OPEN = {
  pseudo: "focus-visible",
  target: "Columns 2 selected",
  opensPopover: true,
  key: "Enter",
} as const satisfies CaseState;

const open = (width: number, props: Partial<SelectorProps> = {}) => ({
  width,
  node: vstack({ padding: 6 }, selector(props), vstack({ height: 420 })),
  state: OPEN,
});

export const cases: readonly Case[] = [
  {
    id: "transfer-list-selector",
    width: 700,
    node: selector({ description: "Shown in the table." }),
  },
  {
    id: "transfer-list-selector-label",
    width: 700,
    node: selector({ triggerLabel: "Name, Status", width: 240, size: "sm" }),
  },
  { id: "transfer-list-selector-open", ...open(720) },
  {
    id: "transfer-list-selector-open-staged",
    ...open(720, {
      commitBehavior: "staged",
      hasSearch: true,
      hasClear: true,
      hasSelectAll: true,
      props: { value: ["name", "status"], reorderable: true },
    }),
  },
  {
    id: "transfer-list-selector-open-narrow",
    ...open(420, { width: 360, commitBehavior: "staged" }),
  },
];
