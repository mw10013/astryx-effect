import { Button } from "astryx-effect/Button.ts";
import { ClickableCard } from "astryx-effect/ClickableCard.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const ClickableCardActionMessage = UiSchema.TaggedEnum({
  PressedCard: {},
  PressedShare: {},
});

export const ClickableCardAction = Html.component({
  name: "ClickableCardAction",
  model: Schema.Struct({ opened: Schema.Number, shared: Schema.Number }),
  message: ClickableCardActionMessage,
}).make({
  init: () => ({ opened: 0, shared: 0 }),
  update: {
    PressedCard: ($) => $.evolve({ opened: (n) => n + 1 }),
    PressedShare: ($) => $.evolve({ shared: (n) => n + 1 }),
  },
  view: (h, model) =>
    VStack(h, { gap: 3 }).children(
      ClickableCard(
        h,
        {
          label: "Open weekly report",
          width: 320,
          onPress: ClickableCardActionMessage.PressedCard(),
        },
        VStack(h, { gap: 3 }).children(
          VStack(h, { gap: 1 }).children(
            Text(h, { type: "label" }).children("Weekly report"),
            Text(h, { type: "supporting" }).children(
              "128 images added, 12 folders shared.",
            ),
          ),
          // A press on the button stays with the button.
          HStack(h, { hAlign: "end" }).children(
            Button(h, {
              label: "Share",
              size: "sm",
              variant: "secondary",
              onPress: ClickableCardActionMessage.PressedShare(),
            }),
          ),
        ),
      ),
      Text(h, { type: "supporting" }).children(
        `Opened ${String(model.opened)} times, shared ${String(model.shared)} times.`,
      ),
    ),
});
