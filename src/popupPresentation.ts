import * as Schema from "effect/Schema";
import * as Component from "effect/ui/Component";
import * as Html from "effect/ui/html/Html";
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
});

const Message = UiSchema.TaggedEnum({
  ChangedCoarse: { matches: Schema.Boolean },
  ChangedCompactTouch: { matches: Schema.Boolean },
  ChangedOpen: { open: Schema.Boolean },
  ChangedProps: {},
});

export const PresentationKey = Component.sharedKey({
  name: "AstryxPopupPresentation",
  schema: Schema.Null,
  message: Message,
  receives: ["ChangedOpen"],
});

export const presentationOpenChanged = (open: boolean) =>
  Message.ChangedOpen({ open });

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
    receives: ["ChangedOpen"],
  },
}).make({
  init: ({ props }) => ({
    coarse: false,
    compactTouch: false,
    mounted: false,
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
    return {
      ...media,
      mounted,
      initiallyOpen: model.initiallyOpen && open,
      open,
      surface:
        mounted && !($.props.open ?? open)
          ? surfaceFor($.props, media)
          : model.surface,
    };
  },
  parts: (_p, { surface, initiallyOpen }) => ({ surface, initiallyOpen }),
});

export const popupPresentation = <M, R>(
  h: Html.H<M>,
  key: string | undefined,
  props: typeof Props.Type,
  view: (surface: Surface, initiallyOpen: boolean) => View.Content<M, R>,
) =>
  Presented(h, {
    key,
    props,
    view: ({ surface, initiallyOpen }) => view(surface, initiallyOpen),
  });
