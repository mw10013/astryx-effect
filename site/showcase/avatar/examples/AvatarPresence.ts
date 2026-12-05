import { Avatar } from "astryx-effect/Avatar.ts";
import { Button } from "astryx-effect/Button.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const PICTURE = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" fill="#0d9488"/><circle cx="24" cy="19" r="9" fill="#ccfbf1"/><path d="M8 48c2-11 9-16 16-16s14 5 16 16z" fill="#ccfbf1"/></svg>',
)}`;

const AvatarPresenceMessage = UiSchema.TaggedEnum({
  ToggledPresence: {},
  ToggledPicture: {},
});

export const AvatarPresence = Html.component({
  name: "AvatarPresence",
  model: Schema.Struct({
    isOnline: Schema.Boolean,
    hasPicture: Schema.Boolean,
  }),
  message: AvatarPresenceMessage,
}).make({
  init: () => ({ isOnline: true, hasPicture: false }),
  update: {
    ToggledPresence: ($) => $.evolve({ isOnline: (isOnline) => !isOnline }),
    ToggledPicture: ($) =>
      $.evolve({ hasPicture: (hasPicture) => !hasPicture }),
  },
  view: (h, model) =>
    VStack(h, { gap: 4, hAlign: "center" }).children(
      HStack(h, { gap: 3, vAlign: "center" }).children(
        Avatar(h, {
          name: "Grace Hopper",
          size: "lg",
          props: { src: model.hasPicture ? PICTURE : undefined },
          status: h.span.style({
            display: "block",
            width: "12px",
            height: "12px",
            borderRadius: "9999px",
            border: "2px solid var(--color-background-surface)",
            backgroundColor: model.isOnline
              ? "var(--color-success)"
              : "var(--color-text-disabled)",
          }),
        }),
        VStack(h, { gap: 0.5 }).children(
          Text(h, { weight: "bold" }).children("Grace Hopper"),
          Text(h, { type: "supporting", color: "secondary" }).children(
            model.isOnline ? "Online" : "Away",
          ),
        ),
      ),
      HStack(h, { gap: 2 }).children(
        Button(h, {
          label: model.isOnline ? "Set away" : "Set online",
          size: "sm",
          onPress: AvatarPresenceMessage.ToggledPresence(),
        }),
        Button(h, {
          label: model.hasPicture ? "Remove picture" : "Add picture",
          size: "sm",
          onPress: AvatarPresenceMessage.ToggledPicture(),
        }),
      ),
    ),
});
