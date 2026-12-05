import { Button } from "astryx-effect/Button.ts";
import { HStack } from "astryx-effect/HStack.ts";
import {
  showToast,
  ToastProvider,
  ToastViewport,
} from "astryx-effect/Toast.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const SaveButtonsMessage = UiSchema.TaggedEnum({
  PressedSave: {},
  PressedFailedSave: {},
});

// Sends to the ToastProvider the viewport renders above it.
const SaveButtons = Html.component({
  name: "SaveButtons",
  model: Schema.Null,
  message: SaveButtonsMessage,
}).make({
  init: () => null,
  update: {
    PressedSave: ($) =>
      $.send(
        ToastProvider,
        showToast({ body: "Changes saved", uniqueID: "types-saved" }),
      ),
    // An error stays until it is dismissed.
    PressedFailedSave: ($) =>
      $.send(
        ToastProvider,
        showToast({
          body: "Couldn't save: Downloads is read-only",
          type: "error",
          uniqueID: "types-failed",
        }),
      ),
  },
  view: (h) =>
    HStack(h, { gap: 2 }).children(
      Button(h, {
        label: "Save",
        onPress: SaveButtonsMessage.PressedSave(),
      }),
      Button(h, {
        label: "Save to Downloads",
        variant: "destructive",
        onPress: SaveButtonsMessage.PressedFailedSave(),
      }),
    ),
});

export const ToastTypes = Html.component({
  name: "ToastTypes",
  model: Schema.Null,
  message: Schema.Never,
}).make({
  init: () => null,
  update: ($) => $.model,
  view: (h) => ToastViewport(h, { view: () => SaveButtons(h, {}) }),
});
