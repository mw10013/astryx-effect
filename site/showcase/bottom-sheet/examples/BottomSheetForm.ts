import { BottomSheet } from "astryx-effect/BottomSheet.ts";
import { Button } from "astryx-effect/Button.ts";
import { TextInput } from "astryx-effect/TextInput.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as KitDrawer from "effect/ui/kit/Drawer";
import * as UiSchema from "effect/ui/UiSchema";

const BottomSheetFormMessage = UiSchema.TaggedEnum({
  PressedCompose: {},
  RequestedClose: { reason: KitDrawer.DrawerDismissReason },
  ChangedSubject: { value: Schema.String },
});

export const BottomSheetForm = Html.component({
  name: "BottomSheetForm",
  model: Schema.Struct({ open: Schema.Boolean, subject: Schema.String }),
  message: BottomSheetFormMessage,
}).make({
  init: () => ({ open: false, subject: "" }),
  update: {
    PressedCompose: ($) => $.evolve({ open: true }),
    RequestedClose: ($, { reason }) =>
      reason === "swipe" ? $.model : $.evolve({ open: false }),
    ChangedSubject: ($, { value }) => $.evolve({ subject: value }),
  },
  view: (h, model) =>
    h.div.children(
      Button(h, {
        label: "New message",
        onPress: BottomSheetFormMessage.PressedCompose(),
      }),
      BottomSheet(
        h,
        {
          label: "New message",
          height: "tall",
          props: { open: model.open, disablePointerDismissal: true },
          onEmit: {
            RequestedOpen: () => undefined,
            RequestedClose: ({ reason }) =>
              BottomSheetFormMessage.RequestedClose({ reason }),
            Settled: () => undefined,
            Snapped: () => undefined,
          },
        },
        (sheet) =>
          VStack(h, { gap: 4 }).children(
            TextInput(h, {
              label: "Subject",
              props: { value: model.subject },
              onUpdate: ({ value }) =>
                BottomSheetFormMessage.ChangedSubject({ value }),
            }),
            Button(h, {
              label: "Send",
              variant: "primary",
              element: sheet.close(h.button),
            }),
          ),
      ),
    ),
});
