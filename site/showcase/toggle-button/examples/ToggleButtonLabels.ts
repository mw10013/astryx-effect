import { svg } from "astryx-effect/glyph.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { ToggleButton } from "astryx-effect/ToggleButton.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import {
  BellOff as BellOffSvg,
  Bell as BellSvg,
  PinOff as PinOffSvg,
  Pin as PinSvg,
} from "lucide-static";

const Bell = svg(BellSvg);
const BellOff = svg(BellOffSvg);
const Pin = svg(PinSvg);
const PinOff = svg(PinOffSvg);

const Size = Schema.Literals(["sm", "md", "lg"]);

const ToggleButtonLabelsMessage = UiSchema.TaggedEnum({
  ToggledPin: { size: Size, pressed: Schema.Boolean },
  ToggledAlerts: { pressed: Schema.Boolean },
});

export const ToggleButtonLabels = Html.component({
  name: "ToggleButtonLabels",
  model: Schema.Struct({
    sm: Schema.Boolean,
    md: Schema.Boolean,
    lg: Schema.Boolean,
    alerts: Schema.Boolean,
  }),
  message: ToggleButtonLabelsMessage,
}).make({
  init: () => ({ sm: false, md: true, lg: false, alerts: true }),
  update: {
    ToggledPin: ($, { size, pressed }) => ({ ...$.model, [size]: pressed }),
    ToggledAlerts: ($, { pressed }) => $.evolve({ alerts: () => pressed }),
  },
  view: (h, model) =>
    VStack(h, { gap: 3, hAlign: "start" }).children(
      Size.literals.map((size) =>
        ToggleButton(h, {
          label: "Pin",
          size,
          icon: Icon(h, { icon: PinOff }),
          pressedIcon: Icon(h, { icon: Pin }),
          props: { pressed: model[size] },
          onToggle: ({ pressed }) =>
            ToggleButtonLabelsMessage.ToggledPin({ size, pressed }),
        }),
      ),
      ToggleButton(h, {
        label: "Alerts",
        icon: Icon(h, { icon: BellOff }),
        pressedIcon: Icon(h, { icon: Bell }),
        elevation: "low",
        props: { pressed: model.alerts },
        onToggle: ({ pressed }) =>
          ToggleButtonLabelsMessage.ToggledAlerts({ pressed }),
      }),
    ),
});
