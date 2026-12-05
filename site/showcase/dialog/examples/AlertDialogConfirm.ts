import { Button } from "astryx-effect/Button.ts";
import { AlertDialog, DialogHeader } from "astryx-effect/Dialog.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Layout, LayoutContent, LayoutFooter } from "astryx-effect/Layout.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as KitDialog from "effect/ui/kit/Dialog";
import * as UiSchema from "effect/ui/UiSchema";

const AlertDialogConfirmMessage = UiSchema.TaggedEnum({
  RequestedOpen: {},
  RequestedClose: {},
});

export const AlertDialogConfirm = Html.component({
  name: "AlertDialogConfirm",
  model: Schema.Struct({ open: Schema.Boolean }),
  message: AlertDialogConfirmMessage,
}).make({
  init: () => ({ open: false }),
  update: {
    RequestedOpen: ($) => $.evolve({ open: true }),
    RequestedClose: ($) => $.evolve({ open: false }),
  },
  view: (h, model) =>
    HStack(h, {}).children(
      Button(h, {
        label: "Discard changes",
        element: KitDialog.DialogTrigger(h, {
          props: { open: model.open, popupId: "alert-dialog-confirm" },
          onPress: AlertDialogConfirmMessage.RequestedOpen(),
        }),
      }),
      AlertDialog(
        h,
        {
          props: { open: model.open, id: "alert-dialog-confirm" },
          onEmit: {
            RequestedOpen: () => AlertDialogConfirmMessage.RequestedOpen(),
            RequestedClose: () => AlertDialogConfirmMessage.RequestedClose(),
            Settled: () => undefined,
          },
        },
        (dialog) =>
          Layout(h, {
            header: DialogHeader(h, dialog, {
              title: "Discard unsaved changes?",
            }),
            content: LayoutContent(h).children(
              "The edits to this prompt since the last save are lost.",
            ),
            footer: LayoutFooter(
              h,
              {},
              HStack(h, { gap: 2, hAlign: "end" }).children(
                Button(h, {
                  label: "Keep editing",
                  variant: "ghost",
                  element: dialog.close(h.button),
                }),
                Button(h, {
                  label: "Discard",
                  variant: "destructive",
                  element: dialog.close(h.button),
                }),
              ),
            ),
          }),
      ),
    ),
});
