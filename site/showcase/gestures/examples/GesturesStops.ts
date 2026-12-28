import { AnimateTo } from "astryx-effect/Animate.ts";
import { Avatar } from "astryx-effect/Avatar.ts";
import { Button } from "astryx-effect/Button.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Component from "effect/ui/Component";
import * as Html from "effect/ui/html/Html";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";

const STEPS = ["Draft", "Review", "Done"];
const STEP_WIDTH = 100;

const StopsMessage = UiSchema.TaggedEnum({
  Picked: { step: Schema.Number },
});

export const GesturesStops = Html.component({
  name: "GesturesStops",
  model: Schema.Struct({ step: Schema.Number }),
  message: StopsMessage,
}).make({
  init: () => ({ step: 0 }),
  update: ($, { step }) => $.set({ step }),
  view: (h, { step }) =>
    VStack(h, { gap: 3 }).children(
      h.div
        .style({ width: `${String(STEP_WIDTH)}px` })
        .onMount(
          AnimateTo({
            x: step * STEP_WIDTH,
            rotate: step * 360,
            spring: { response: 0.6, dampingRatio: 0.7 },
          }).pipe(Mount.map(() => Component.noop)),
        )
        .children(
          HStack(h, { justify: "center" }).children(
            Avatar(h, { name: "Grace Hopper", size: "md" }),
          ),
        ),
      HStack(h, {}).children(
        STEPS.map((label, at) =>
          Button(h, {
            key: label,
            label,
            variant: at === step ? "primary" : "ghost",
            onPress: StopsMessage.Picked({ step: at }),
          })
            .attr("aria-pressed", at === step ? "true" : "false")
            .style({ width: `${String(STEP_WIDTH)}px` }),
        ),
      ),
    ),
});
