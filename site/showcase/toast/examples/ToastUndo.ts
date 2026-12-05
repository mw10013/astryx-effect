import { Button } from "astryx-effect/Button.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Text } from "astryx-effect/Text.ts";
import {
  showToast,
  ToastProvider,
  ToastViewport,
} from "astryx-effect/Toast.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const ArchiveButtonMessage = UiSchema.TaggedEnum({ PressedArchive: {} });
const ArchiveButtonEvents = UiSchema.TaggedEnum({ Archived: {} });

// Shows the toast, and tells the page the message moved.
const ArchiveButton = Html.component({
  name: "ArchiveButton",
  props: Schema.Struct({ isArchived: Schema.Boolean }),
  model: Schema.Null,
  message: ArchiveButtonMessage,
  events: ArchiveButtonEvents,
}).make({
  init: () => null,
  update: ($) =>
    $.send(
      ToastProvider,
      showToast({
        body: "Message archived",
        isAutoHide: false,
        uniqueID: "undo-archived",
      }),
    ).emit(ArchiveButtonEvents.Archived()),
  view: (h) =>
    Button(h, {
      label: "Archive",
      props: { disabled: h.props.isArchived },
      onPress: ArchiveButtonMessage.PressedArchive(),
    }),
});

const ToastUndoMessage = UiSchema.TaggedEnum({
  Archived: {},
  PressedUndo: {},
});

export const ToastUndo = Html.component({
  name: "ToastUndo",
  model: Schema.Struct({ isArchived: Schema.Boolean }),
  message: ToastUndoMessage,
}).make({
  init: () => ({ isArchived: false }),
  update: {
    Archived: ($) => $.evolve({ isArchived: true }),
    PressedUndo: ($) => $.evolve({ isArchived: false }),
  },
  view: (h, model) =>
    ToastViewport(h, {
      // Undo closes the toast, as its close part, and sends this page a
      // message.
      endContent: (_toast, close) =>
        Button(h, {
          label: "Undo",
          variant: "ghost",
          element: close.on("click", ToastUndoMessage.PressedUndo()),
        }),
      view: () =>
        HStack(h, { gap: 4, vAlign: "center" }).children(
          Text(h, { type: "body" }).children(
            model.isArchived ? "Inbox is empty" : "1 message in Inbox",
          ),
          ArchiveButton(h, {
            props: { isArchived: model.isArchived },
            onEmit: { Archived: () => ToastUndoMessage.Archived() },
          }),
        ),
    }),
});
