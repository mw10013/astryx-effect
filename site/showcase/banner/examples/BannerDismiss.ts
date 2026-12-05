import { Banner } from "astryx-effect/Banner.ts";
import { Button } from "astryx-effect/Button.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const BannerDismissMessage = UiSchema.TaggedEnum({
  Dismissed: {},
  Restored: {},
});

export const BannerDismiss = Html.component({
  name: "BannerDismiss",
  model: Schema.Struct({ isDismissed: Schema.Boolean }),
  message: BannerDismissMessage,
}).make({
  init: () => ({ isDismissed: false }),
  update: ($, message) =>
    $.evolve({ isDismissed: () => message._tag === "Dismissed" }),
  view: (h, model) =>
    VStack(h, { width: "100%", maxWidth: 520 }).children(
      model.isDismissed
        ? HStack(h, { hAlign: "center" }).children(
            Button(h, {
              label: "Show the banner",
              onPress: BannerDismissMessage.Restored(),
            }),
          )
        : Banner(h, {
            status: "info",
            title: "A new version is ready",
            description: "Reload to get the latest features.",
            endContent: [
              Button(h, {
                label: "Dismiss",
                size: "sm",
                variant: "ghost",
                onPress: BannerDismissMessage.Dismissed(),
              }),
              Button(h, { label: "Reload", size: "sm" }),
            ],
          }),
    ),
});
