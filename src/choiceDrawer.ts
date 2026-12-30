import * as Schema from "effect/Schema";
import * as Command from "effect/ui/Command";
import type * as Component from "effect/ui/Component";
import * as Html from "effect/ui/html/Html";
import * as HtmlCommand from "effect/ui/html/HtmlCommand";
import * as KitDrawer from "effect/ui/kit/Drawer";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import { withStyleX } from "./internal.ts";
import {
  PresentationKey,
  presentationOpenChanged,
  presentationSheetClosed,
} from "./popupPresentation.ts";
import { visuallyHiddenStyles } from "./VisuallyHidden.ts";

const OpenChanged = UiSchema.TaggedEnum({
  ChangedOpen: { open: Schema.Boolean },
});

const DrawerMessage = UiSchema.TaggedEnum({
  ChangedOpen: { open: Schema.Boolean },
  FocusedFormControl: {},
  SettledClose: {},
});
const Trigger = Html.ref("AstryxChoiceDrawer.trigger", "button");

export const ChoiceDrawer = Html.component({
  name: "AstryxChoiceDrawer",
  model: Schema.Boolean,
  message: DrawerMessage,
  events: OpenChanged,
  reads: { presentation: { provider: PresentationKey, optional: true } },
  restore: false,
}).make({
  init: () => false,
  update: {
    ChangedOpen: ($, { open }) =>
      $.set(open)
        .send(PresentationKey, presentationOpenChanged(open))
        .emit(OpenChanged.ChangedOpen({ open })),
    SettledClose: ($) => $.send(PresentationKey, presentationSheetClosed()),
    FocusedFormControl: ($) =>
      $.run(HtmlCommand.Focus.make({ ref: Trigger }).pipe(Command.asNoop)),
  },
  parts: (p, open) =>
    p.child(KitDrawer.Drawer, {
      props: { open, swipeDirection: "down", virtualKeyboard: true },
      onEmit: {
        RequestedOpen: () => DrawerMessage.ChangedOpen({ open: true }),
        RequestedClose: () => DrawerMessage.ChangedOpen({ open: false }),
        Settled: ({ open }) =>
          open ? undefined : DrawerMessage.SettledClose(),
        Snapped: () => undefined,
      },
      parts: (sheet) => ({
        open,
        sheet,
        trigger: p.part(sheet.trigger, (b) => b.ref(Trigger)),
        formControl: p.part("input", (b) =>
          b.on("focus", DrawerMessage.FocusedFormControl()),
        ),
      }),
    }),
});

export const choiceForm = <M>(
  h: Html.H<M>,
  values: readonly { readonly value: string }[],
  props: {
    readonly name?: string | undefined;
    readonly form?: string | undefined;
  },
  disabled: boolean,
  required: boolean,
  control: Component.Headless.Parts<typeof ChoiceDrawer>["formControl"],
): View.Children<M, never> => [
  required &&
    withStyleX(
      control(h.input)
        .attrs({
          type: "text",
          "aria-hidden": "true",
          tabindex: "-1",
          required: "",
          form: props.form,
        })
        .disabled(disabled)
        .value(values.length === 0 ? "" : "selected"),
      visuallyHiddenStyles.visuallyHidden,
    ),
  ...(props.name === undefined
    ? []
    : values.map(({ value }) =>
        h.input
          .key(value)
          .attrs({ type: "hidden", name: props.name, form: props.form, value })
          .disabled(disabled),
      )),
];
