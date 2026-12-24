import { MultiSelector } from "astryx-effect/MultiSelector.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const MultiSelectorSectionsMessage = UiSchema.TaggedEnum({
  PickedFabrics: { value: Schema.Array(Schema.String) },
});

export const MultiSelectorSections = Html.component({
  name: "MultiSelectorSections",
  model: Schema.Struct({ fabrics: Schema.Array(Schema.String) }),
  message: MultiSelectorSectionsMessage,
}).make({
  init: () => ({ fabrics: [] }),
  update: ($, { value }) => $.evolve({ fabrics: () => value }),
  view: (h, model) =>
    MultiSelector(h, {
      label: "Fabrics",
      placeholder: "Any fabric",
      triggerDisplay: "labels",
      indicatorPosition: "end",
      hasClear: true,
      width: 320,
      options: [
        {
          type: "section",
          title: "Natural",
          options: [
            { value: "wool", label: "Wool" },
            { value: "cotton", label: "Cotton" },
            { value: "linen", label: "Linen" },
          ],
        },
        { type: "divider" },
        {
          type: "section",
          title: "Synthetic",
          options: [
            { value: "nylon", label: "Nylon" },
            { value: "polyester", label: "Polyester", disabled: true },
          ],
        },
      ],
      props: { value: model.fabrics },
      onEmit: {
        Picked: ({ value }) =>
          MultiSelectorSectionsMessage.PickedFabrics({ value }),
        Created: () => undefined,
      },
    }),
});
