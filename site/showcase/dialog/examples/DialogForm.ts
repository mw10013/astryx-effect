import { Button } from "astryx-effect/Button.ts";
import { Dialog, DialogHeader } from "astryx-effect/Dialog.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Layout, LayoutContent, LayoutFooter } from "astryx-effect/Layout.ts";
import { Text } from "astryx-effect/Text.ts";
import { TextInput } from "astryx-effect/TextInput.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as KitDialog from "effect/ui/kit/Dialog";
import * as UiSchema from "effect/ui/UiSchema";

const DialogFormMessage = UiSchema.TaggedEnum({
  RequestedOpen: {},
  RequestedClose: {},
  ChangedDraft: { value: Schema.String },
  Saved: {},
});

export const DialogForm = Html.component({
  name: "DialogForm",
  model: Schema.Struct({
    open: Schema.Boolean,
    name: Schema.String,
    draft: Schema.String,
  }),
  message: DialogFormMessage,
}).make({
  init: () => ({ open: false, name: "model-001", draft: "model-001" }),
  update: {
    RequestedOpen: ($) => $.evolve({ open: true, draft: $.model.name }),
    RequestedClose: ($) => $.evolve({ open: false }),
    ChangedDraft: ($, { value }) => $.evolve({ draft: value }),
    Saved: ($) => $.evolve({ open: false, name: $.model.draft }),
  },
  view: (h, model) =>
    HStack(h, { gap: 3, vAlign: "center" }).children(
      Text(h, { weight: "semibold" }).children(model.name),
      Button(h, {
        label: "Rename",
        element: KitDialog.DialogTrigger(h, {
          props: { open: model.open, popupId: "dialog-form" },
          onPress: DialogFormMessage.RequestedOpen(),
        }),
      }),
      Dialog(
        h,
        {
          width: 360,
          props: {
            open: model.open,
            id: "dialog-form",
            disablePointerDismissal: true,
          },
          onEmit: {
            RequestedOpen: () => DialogFormMessage.RequestedOpen(),
            RequestedClose: () => DialogFormMessage.RequestedClose(),
            Settled: () => undefined,
          },
        },
        (dialog) =>
          Layout(h, {
            header: DialogHeader(h, dialog, { title: "Rename folder" }),
            content: LayoutContent(h).children(
              TextInput(h, {
                label: "Name",
                props: { value: model.draft },
                onUpdate: ({ value }) =>
                  DialogFormMessage.ChangedDraft({ value }),
              }),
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
                  label: "Save",
                  variant: "primary",
                  onPress: DialogFormMessage.Saved(),
                }),
              ),
            ),
          }),
      ),
    ),
});
