import { MultiSelector } from "astryx-effect/MultiSelector.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as Combobox from "effect/ui/kit/Combobox";
import * as UiSchema from "effect/ui/UiSchema";

const MultiSelectorSectionsMessage = UiSchema.TaggedEnum({
  PickedFabrics: { value: Combobox.ComboboxValue },
});

export const MultiSelectorSections = Html.component({
  name: "MultiSelectorSections",
  model: Schema.Struct({ fabrics: Combobox.ComboboxValue }),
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
        RequestedInputValue: () => undefined,
      },
    }),
});
