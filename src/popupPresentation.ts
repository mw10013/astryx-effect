import * as Schema from "effect/Schema";
import * as Command from "effect/ui/Command";
import * as Component from "effect/ui/Component";
import * as Html from "effect/ui/html/Html";
import * as HtmlCommand from "effect/ui/html/HtmlCommand";
import * as HtmlSubscription from "effect/ui/html/HtmlSubscription";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

const Presentation = Schema.Literals(["auto", "popover", "sheet"]);
export type Presentation = typeof Presentation.Type;

const NativePicker = Schema.Literals(["always", "touch", "never"]);
export type NativePicker = typeof NativePicker.Type;

const Surface = Schema.Literals(["popover", "sheet", "native"]);
type Surface = typeof Surface.Type;

const Props = Schema.Struct({
  presentation: Presentation,
  nativePicker: Schema.optional(NativePicker),
  open: Schema.optional(Schema.Boolean),
  initiallyOpen: Schema.optional(Schema.Boolean),
  waitForSheet: Schema.optional(Schema.Boolean),
  restoreButtonFocus: Schema.optional(Schema.Boolean),
});

const Message = UiSchema.TaggedEnum({
  ChangedCoarse: { matches: Schema.Boolean },
  ChangedCompactTouch: { matches: Schema.Boolean },
  ChangedOpen: { open: Schema.Boolean },
  ChangedProps: {},
  SettledSheetClose: {},
});

export const PresentationKey = Component.sharedKey({
  name: "AstryxPopupPresentation",
  schema: Schema.Null,
  message: Message,
  receives: ["ChangedOpen", "SettledSheetClose"],
});

export const presentationOpenChanged = (open: boolean) =>
  Message.ChangedOpen({ open });

export const presentationSheetClosed = Message.SettledSheetClose;

const Trigger = Html.ref("AstryxPopupPresentation.trigger", "button");

interface Media {
  readonly coarse: boolean;
  readonly compactTouch: boolean;
}

const surfaceFor = (props: typeof Props.Type, media: Media): Surface => {
  if (
    props.nativePicker === "always" ||
    (props.nativePicker === "touch" && media.coarse)
  )
    return "native";
  if (
    props.presentation === "sheet" ||
    (props.presentation === "auto" && media.compactTouch)
  )
    return "sheet";
  return "popover";
};

const Presented = Html.component({
  name: "AstryxPopupPresentation",
  props: Props,
  model: Schema.Struct({
    coarse: Schema.Boolean,
    compactTouch: Schema.Boolean,
    mounted: Schema.Boolean,
    waitingForSheet: Schema.Boolean,
    initiallyOpen: Schema.Boolean,
    open: Schema.Boolean,
    surface: Surface,
  }),
  message: Message,
  restore: false,
  shares: {
    key: PresentationKey,
    value: () => null,
    schema: Schema.Null,
    receives: ["ChangedOpen", "SettledSheetClose"],
  },
}).make({
  init: ({ props }) => ({
    coarse: false,
    compactTouch: false,
    mounted: false,
    waitingForSheet: false,
    initiallyOpen: props.initiallyOpen === true,
    open: props.initiallyOpen === true,
    surface: "popover",
  }),
  onPropsChange: () => Message.ChangedProps(),
  subscriptions: () => [
    HtmlSubscription.onMediaQuery("(pointer: coarse)", (matches) =>
      Message.ChangedCoarse({ matches }),
    ),
    HtmlSubscription.onMediaQuery(
      "(pointer: coarse) and (width < 768px), (pointer: coarse) and (height < 500px)",
      (matches) => Message.ChangedCompactTouch({ matches }),
    ),
  ],
  update: ($, message) => {
    const model = $.model;
    const media = {
      coarse: message._tag === "ChangedCoarse" ? message.matches : model.coarse,
      compactTouch:
        message._tag === "ChangedCompactTouch"
          ? message.matches
          : model.compactTouch,
    };
    const mounted =
      model.mounted ||
      message._tag === "ChangedCoarse" ||
      message._tag === "ChangedCompactTouch";
    const open = message._tag === "ChangedOpen" ? message.open : model.open;
    const isOpen = $.props.open ?? open;
    const waitingForSheet =
      $.props.waitForSheet === true &&
      model.surface === "sheet" &&
      (isOpen ||
        (model.waitingForSheet && message._tag !== "SettledSheetClose"));
    const surface =
      mounted && !isOpen && !waitingForSheet
        ? surfaceFor($.props, media)
        : model.surface;
    const next = {
      ...media,
      mounted,
      waitingForSheet,
      initiallyOpen: model.initiallyOpen && open,
      open,
      surface,
    };
    return message._tag === "SettledSheetClose" &&
      model.surface !== surface &&
      $.props.restoreButtonFocus === true
      ? $.set(next).run(
          HtmlCommand.Focus.make({ ref: Trigger }).pipe(Command.asNoop),
        )
      : next;
  },
  parts: (p, { surface, initiallyOpen }) => ({
    surface,
    initiallyOpen,
    trigger: p.part("button", (button) => button.ref(Trigger)),
  }),
});

export type PresentationTrigger = Component.Headless.Parts<
  typeof Presented
>["trigger"];

export const popupPresentation = <M, R>(
  h: Html.H<M>,
  key: string | undefined,
  props: typeof Props.Type,
  view: (
    surface: Surface,
    initiallyOpen: boolean,
    trigger: PresentationTrigger,
  ) => View.Content<M, R>,
) =>
  Presented(h, {
    key,
    props,
    view: ({ surface, initiallyOpen, trigger }) =>
      view(surface, initiallyOpen, trigger),
  });
