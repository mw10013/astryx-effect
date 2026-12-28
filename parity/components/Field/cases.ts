import type { FieldProps } from "#astryx-effect/Field.ts";
import type { Case, Child, Node } from "#parity/cases.ts";
import {
  text,
  TEXT_INPUT_STATUS_VARIANTS,
  TEXT_INPUT_STATUSES,
  W,
} from "#parity/shared/cases.ts";

type FieldCaseProps = Omit<FieldProps, "xstyle" | "key">;

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Field: {
      readonly props: FieldCaseProps;
      readonly children: readonly Child[];
    };
  }
}

const segments: Node = {
  component: "SegmentedControl",
  props: { label: "How often", props: { value: "daily" } },
  children: (["daily", "weekly"] as const).map((value) => ({
    component: "SegmentedControlItem",
    props: { value, label: value },
    children: [],
  })),
};

const plans: Node = {
  component: "Grid",
  props: { columns: 2, gap: 3 },
  children: ["Starter", "Growth"].map((label) => ({
    component: "SelectableCard",
    props: { label, isSelected: label === "Growth" },
    children: [text(label)],
  })),
};

const field = (
  props: Partial<FieldCaseProps>,
  content: Node = segments,
): Node => ({
  component: "Field",
  props: { label: "How often", ...props },
  children: [content],
});

export const cases: readonly Case[] = [
  {
    id: "field-help-or-busy",
    width: W,
    node: field({ labelTooltip: "Plan details" }),
  },
  { id: "field-group", width: W, node: field({}) },
  { id: "field-group-cards", width: W, node: field({ label: "Plan" }, plans) },
  {
    id: "field-group-described-required",
    width: W,
    node: field({ description: "Sent at 9 AM", isRequired: true }),
  },
  {
    id: "field-group-optional",
    width: W,
    node: field({ isOptional: true }),
  },
  {
    id: "field-group-disabled",
    width: W,
    node: field({ props: { disabled: true } }),
  },
  {
    id: "field-group-label-hidden",
    width: W,
    node: field({ isLabelHidden: true, description: "Sent at 9 AM" }),
  },
  { id: "field-group-width", width: W, node: field({ width: 200 }, plans) },
  ...TEXT_INPUT_STATUS_VARIANTS.flatMap((statusVariant) =>
    TEXT_INPUT_STATUSES.map((type) => ({
      id: `field-group-${statusVariant}-${type}`,
      width: W,
      node: field({
        statusVariant,
        ...(type === "error"
          ? { props: { invalid: true }, error: "Pick how often" }
          : { status: { type, message: `The ${type} message` } }),
      }),
    })),
  ),
  {
    id: "field-group-horizontal-labels",
    width: 480,
    node: {
      component: "FormLayout",
      props: { direction: "horizontal-labels" },
      children: [
        field({
          description: "Sent at 9 AM",
          statusVariant: "detached",
          props: { invalid: true },
          error: "Pick how often",
        }),
      ],
    },
  },
];
