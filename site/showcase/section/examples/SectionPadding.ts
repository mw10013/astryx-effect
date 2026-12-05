import { Section } from "astryx-effect/Section.ts";
import { SegmentedControl } from "astryx-effect/SegmentedControl.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const Padding = Schema.Literals([0, 2, 4, 6, 10]);

const SectionPaddingMessage = UiSchema.TaggedEnum({
  PickedPadding: { value: Schema.String },
});

export const SectionPadding = Html.component({
  name: "SectionPadding",
  model: Schema.Struct({ padding: Padding }),
  message: SectionPaddingMessage,
}).make({
  init: () => ({ padding: 4 as const }),
  update: ($, { value }) => {
    const padding = Number(value);
    return Schema.is(Padding)(padding)
      ? $.evolve({ padding: () => padding })
      : $.model;
  },
  view: (h, model) =>
    VStack(h, { gap: 4, width: 360 }).children(
      SegmentedControl(
        h,
        {
          label: "Padding",
          props: { value: String(model.padding) },
          onEmit: {
            Picked: ({ value }) =>
              SectionPaddingMessage.PickedPadding({ value }),
          },
        },
        Padding.literals.map((step) => ({
          value: String(step),
          label: String(step),
        })),
      ),
      Section(
        h,
        { dividers: ["top", "bottom", "start", "end"], padding: model.padding },
        Text(h).children(`Padding ${String(model.padding)}`),
      ),
    ),
});
