import { ToggleButtonGroup } from "astryx-effect/ToggleButtonGroup.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const ToggleButtonGroupSizesMessage = UiSchema.TaggedEnum({
  ToggledZoom: { value: Schema.Array(Schema.String) },
});

const ZOOMS = [
  { value: "fit", label: "Fit" },
  { value: "100", label: "100%" },
  { value: "200", label: "200%" },
];

export const ToggleButtonGroupSizes = Html.component({
  name: "ToggleButtonGroupSizes",
  model: Schema.Struct({ zoom: Schema.Array(Schema.String) }),
  message: ToggleButtonGroupSizesMessage,
}).make({
  init: () => ({ zoom: ["fit"] }),
  update: ($, { value }) => $.evolve({ zoom: () => value }),
  view: (h, model) =>
    VStack(h, { gap: 4, hAlign: "center" }).children(
      (["sm", "md", "lg"] as const).map((size) =>
        ToggleButtonGroup(
          h,
          {
            key: size,
            label: `Zoom, size ${size}`,
            size,
            props: { value: model.zoom },
            onEmit: {
              Toggled: ({ value }) =>
                ToggleButtonGroupSizesMessage.ToggledZoom({ value }),
            },
          },
          ZOOMS,
        ),
      ),
    ),
});
