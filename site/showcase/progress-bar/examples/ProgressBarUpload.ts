import { Button } from "astryx-effect/Button.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { ProgressBar } from "astryx-effect/ProgressBar.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const ProgressBarUploadMessage = UiSchema.TaggedEnum({
  SentChunk: {},
  Restarted: {},
});

export const ProgressBarUpload = Html.component({
  name: "ProgressBarUpload",
  model: Schema.Struct({ sent: Schema.Number }),
  message: ProgressBarUploadMessage,
}).make({
  init: () => ({ sent: 30 }),
  update: ($, message) =>
    $.evolve({
      sent: (sent) =>
        message._tag === "Restarted" ? 0 : Math.min(sent + 10, 100),
    }),
  view: (h, model) =>
    VStack(h, { gap: 4, width: "100%", maxWidth: 360 }).children(
      ProgressBar(h, {
        label: model.sent === 100 ? "Upload complete" : "Uploading photos",
        hasValueLabel: true,
        variant: model.sent === 100 ? "success" : "accent",
        props: { value: model.sent },
      }),
      HStack(h, { gap: 2, hAlign: "end" }).children(
        Button(h, {
          label: "Restart",
          size: "sm",
          variant: "ghost",
          onPress: ProgressBarUploadMessage.Restarted(),
        }),
        Button(h, {
          label: "Send 10%",
          size: "sm",
          onPress: ProgressBarUploadMessage.SentChunk(),
        }),
      ),
    ),
});
