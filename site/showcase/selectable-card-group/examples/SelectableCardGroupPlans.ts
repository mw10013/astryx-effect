import { SelectableCardGroup } from "astryx-effect/SelectableCardGroup.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const plans = [
  {
    value: "starter",
    label: "Starter",
    detail: "For personal projects and small teams.",
  },
  {
    value: "team",
    label: "Team",
    detail: "Shared workspaces and permission controls.",
  },
  {
    value: "enterprise",
    label: "Enterprise",
    detail: "Available through a sales agreement.",
    disabled: true,
  },
] as const;

const addOns = [
  {
    value: "backups",
    label: "Backups",
    detail: "Nightly snapshots kept for 30 days.",
  },
  {
    value: "exports",
    label: "Exports",
    detail: "Download an archive of your workspace.",
  },
] as const;

const cards = <M>(
  h: Html.H<M>,
  items: readonly {
    readonly value: string;
    readonly label: string;
    readonly detail: string;
    readonly disabled?: boolean;
  }[],
) =>
  items.map(({ detail, ...item }) => ({
    ...item,
    width: 215,
    children: VStack(h, { gap: 1 }).children(
      Text(h, { type: "label" }).children(item.label),
      Text(h, { type: "supporting" }).children(detail),
    ),
  }));

const Message = UiSchema.TaggedEnum({
  PickedPlan: { value: Schema.NullOr(Schema.String) },
  UpdatedAddOns: { value: Schema.Array(Schema.String) },
});

export const SelectableCardGroupPlans = Html.component({
  name: "SelectableCardGroupPlans",
  model: Schema.Struct({
    plan: Schema.NullOr(Schema.String),
    addOns: Schema.Array(Schema.String),
  }),
  message: Message,
}).make({
  init: () => ({ plan: "starter", addOns: [] }),
  update: {
    PickedPlan: ($, { value }) => $.evolve({ plan: value }),
    UpdatedAddOns: ($, { value }) => $.evolve({ addOns: value }),
  },
  view: (h, model) =>
    VStack(h, { gap: 4 }).children(
      SelectableCardGroup(
        h,
        {
          key: "plan",
          type: "singleClearable",
          label: "Plan",
          description: "Choose how your workspace is billed.",
          props: { value: model.plan, name: "plan" },
          onEmit: { Picked: ({ value }) => Message.PickedPlan({ value }) },
          onClear: Message.PickedPlan({ value: null }),
        },
        cards(h, plans),
      ),
      SelectableCardGroup(
        h,
        {
          key: "add-ons",
          type: "multiple",
          label: "Add-ons",
          props: { value: model.addOns, name: "addOns" },
          onEmit: { Updated: ({ value }) => Message.UpdatedAddOns({ value }) },
        },
        cards(h, addOns),
      ),
    ),
});
