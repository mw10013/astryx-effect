import { Button } from "astryx-effect/Button.ts";
import { Dialog, DialogHeader } from "astryx-effect/Dialog.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Layout, LayoutContent, LayoutFooter } from "astryx-effect/Layout.ts";
import { Text } from "astryx-effect/Text.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as KitDialog from "effect/ui/kit/Dialog";
import * as UiSchema from "effect/ui/UiSchema";

const DialogConfirmMessage = UiSchema.TaggedEnum({
  RequestedOpen: {},
  RequestedClose: {},
  ConfirmedTrash: {},
});

export const DialogConfirm = Html.component({
  name: "DialogConfirm",
  model: Schema.Struct({ open: Schema.Boolean, trashed: Schema.Boolean }),
  message: DialogConfirmMessage,
}).make({
  init: () => ({ open: false, trashed: false }),
  update: {
    RequestedOpen: ($) => $.evolve({ open: true }),
    RequestedClose: ($) => $.evolve({ open: false }),
    ConfirmedTrash: ($) => $.evolve({ open: false, trashed: true }),
  },
  view: (h, model) =>
    HStack(h, { gap: 3, vAlign: "center" }).children(
      Button(h, {
        label: "Trash folder",
        variant: "destructive",
        element: KitDialog.DialogTrigger(h, {
          props: { open: model.open, popupId: "dialog-confirm" },
          onPress: DialogConfirmMessage.RequestedOpen(),
        }),
      }),
      model.trashed &&
        Text(h, { type: "supporting" }).children("Moved to Trash"),
      Dialog(
        h,
        {
          props: { open: model.open, id: "dialog-confirm" },
          onEmit: {
            RequestedOpen: () => DialogConfirmMessage.RequestedOpen(),
            RequestedClose: () => DialogConfirmMessage.RequestedClose(),
            Settled: () => undefined,
          },
        },
        (dialog) =>
          Layout(h, {
            header: DialogHeader(h, dialog, {
              title: "Trash folder?",
              subtitle: "Stash/models/model-001",
              hasClose: true,
            }),
            content: LayoutContent(h).children(
              "The whole folder moves to the Trash, with every image and note in it.",
            ),
            footer: LayoutFooter(
              h,
              {},
              HStack(h, { gap: 2, hAlign: "end" }).children(
                Button(h, {
                  label: "Cancel",
                  variant: "ghost",
                  element: dialog.close(h.button),
                }),
                Button(h, {
                  label: "Move to Trash",
                  variant: "destructive",
                  onPress: DialogConfirmMessage.ConfirmedTrash(),
                }),
              ),
            ),
          }),
      ),
    ),
});
