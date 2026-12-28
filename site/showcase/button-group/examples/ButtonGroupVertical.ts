import { ButtonGroup } from "astryx-effect/ButtonGroup.ts";
import { svg } from "astryx-effect/glyph.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { IconButton } from "astryx-effect/IconButton.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import { Minus as MinusSvg, Plus as PlusSvg } from "lucide-static";

const STEPS = [
  { value: "in", label: "Zoom in", icon: svg(PlusSvg), by: 25 },
  { value: "out", label: "Zoom out", icon: svg(MinusSvg), by: -25 },
];

const ButtonGroupVerticalMessage = UiSchema.TaggedEnum({
  Zoomed: { by: Schema.Number },
});

export const ButtonGroupVertical = Html.component({
  name: "ButtonGroupVertical",
  model: Schema.Struct({ zoom: Schema.Number }),
  message: ButtonGroupVerticalMessage,
}).make({
  init: () => ({ zoom: 100 }),
  update: ($, { by }) =>
    $.evolve({ zoom: (zoom) => Math.min(200, Math.max(25, zoom + by)) }),
  view: (h, model) =>
    VStack(h, { gap: 3, hAlign: "center" }).children(
      ButtonGroup(
        h,
        {
          label: "Zoom",
          elevation: "med",
          props: {
            orientation: "vertical",
            items: STEPS.map(({ value }) => ({ value })),
          },
        },
        (member) =>
          STEPS.map(({ value, label, icon, by }) =>
            IconButton(h, {
              label,
              icon: Icon(h, { icon }),
              buttonGroup: member(value),
              onPress: ButtonGroupVerticalMessage.Zoomed({ by }),
            }),
          ),
      ),
      Text(h, { type: "supporting" }).children(`${String(model.zoom)}%`),
    ),
});
