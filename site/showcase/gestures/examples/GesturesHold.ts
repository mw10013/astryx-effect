import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { TrackLongPress } from "astryx-effect/LongPress.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";

const REACTIONS = ["Agree", "Thanks", "Looking"];

const HoldMessage = UiSchema.TaggedEnum({
  Held: {},
  PressedReact: {},
  Picked: { reaction: Schema.String },
});

export const GesturesHold = Html.component({
  name: "GesturesHold",
  model: Schema.Struct({
    isPicking: Schema.Boolean,
    reaction: Schema.UndefinedOr(Schema.String),
  }),
  message: HoldMessage,
}).make({
  init: () => ({ isPicking: false, reaction: undefined }),
  update: {
    Held: ($) => $.evolve({ isPicking: () => true }),
    PressedReact: ($) => $.evolve({ isPicking: (isPicking) => !isPicking }),
    Picked: ($, { reaction }) => $.set({ isPicking: false, reaction }),
  },
  view: (h, { isPicking, reaction }) =>
    VStack(h, { gap: 2, width: 360, maxWidth: "100%" }).children(
      Card(h, {})
        .onMount(TrackLongPress().pipe(Mount.map(() => HoldMessage.Held())))
        .children(
          VStack(h, { gap: 1 }).children(
            Text(h, { weight: "bold" }).children("Ada"),
            Text(h, {}).children(
              "The new release is out. Thanks to everyone who tested it!",
            ),
          ),
        ),
      HStack(h, { gap: 2, align: "center", wrap: "wrap" }).children(
        Button(h, {
          label: reaction ?? "React",
          size: "sm",
          onPress: HoldMessage.PressedReact(),
        }).attr("aria-expanded", isPicking ? "true" : "false"),
        isPicking &&
          REACTIONS.map((option) =>
            Button(h, {
              key: option,
              label: option,
              size: "sm",
              variant: "ghost",
              onPress: HoldMessage.Picked({ reaction: option }),
            }),
          ),
      ),
    ),
});
