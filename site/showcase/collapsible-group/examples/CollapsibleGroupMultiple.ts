import {
  CollapsibleGroup,
  CollapsibleGroupItem,
} from "astryx-effect/CollapsibleGroup.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const FILTERS = [
  { value: "size", label: "Size", options: "Small, medium, large" },
  { value: "color", label: "Color", options: "Black, sand, olive" },
  { value: "store", label: "In store (sign in first)", options: "Portland" },
];

const CollapsibleGroupMultipleMessage = UiSchema.TaggedEnum({
  Toggled: { open: Schema.Array(Schema.String) },
});

export const CollapsibleGroupMultiple = Html.component({
  name: "CollapsibleGroupMultiple",
  model: Schema.Struct({ open: Schema.Array(Schema.String) }),
  message: CollapsibleGroupMultipleMessage,
}).make({
  init: () => ({ open: ["size", "color"] }),
  update: ($, { open }) => $.evolve({ open: () => open }),
  view: (h, model) =>
    VStack(h, { width: 360 }).children(
      CollapsibleGroup(
        h,
        {
          hasDividers: true,
          density: "compact",
          chevronPosition: "start",
          props: { value: model.open, multiple: true },
          onEmit: {
            Toggled: ({ value }) =>
              CollapsibleGroupMultipleMessage.Toggled({ open: value }),
          },
        },
        (group) =>
          FILTERS.map(({ value, label, options }) =>
            CollapsibleGroupItem(h, {
              key: value,
              group,
              props: { value, disabled: value === "store" },
              trigger: label,
              children: options,
            }),
          ),
      ),
    ),
});
