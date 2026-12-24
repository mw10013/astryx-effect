import { Button } from "#astryx-effect/Button.ts";
import { AlertDialog, Dialog, DialogHeader } from "#astryx-effect/Dialog.ts";
import type { DrawField } from "#behavior/effect.ts";

export const draw: DrawField = (h, field) =>
  h.div.children(
    Button(h, { label: "Rename", onPress: field.toggled(true) }),
    (field.variant === "alert" ? AlertDialog : Dialog)(
      h,
      {
        key: "rename",
        props: { open: field.isOpen },
        onEmit: {
          RequestedOpen: () => field.toggled(true),
          RequestedClose: () => field.toggled(false),
          Settled: () => undefined,
        },
      },
      (dialog) =>
        h.div.children(
          DialogHeader(h, dialog, {
            title: "Rename",
            hasClose: true,
          }),
          h.p
            .attr("data-behavior-text", "")
            .children("Give the model a new name that no one has used."),
          h.input.attr("type", "text").attr("aria-label", "New name"),
          Button(h, { label: "Save", onPress: field.did("own:save") }),
        ),
    ),
  );
