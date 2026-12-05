import { Button } from "astryx-effect/Button.ts";
import { DropdownMenu } from "astryx-effect/DropdownMenu.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Kbd } from "astryx-effect/Kbd.ts";
import { Text } from "astryx-effect/Text.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const ACTIONS = [
  { value: "copy", label: "Copy", keys: "mod+c" },
  { value: "paste", label: "Paste", keys: "mod+v" },
  { value: "find", label: "Find", keys: "mod+f" },
  { value: "close", label: "Close tab", keys: "mod+w" },
];

const KbdMenuMessage = UiSchema.TaggedEnum({
  RequestedOpen: {},
  RequestedClose: {},
  Picked: { value: Schema.String },
});

export const KbdMenu = Html.component({
  name: "KbdMenu",
  model: Schema.Struct({
    open: Schema.Boolean,
    picked: Schema.NullOr(Schema.String),
  }),
  message: KbdMenuMessage,
}).make({
  init: () => ({ open: false, picked: null }),
  update: {
    RequestedOpen: ($) => $.evolve({ open: true }),
    RequestedClose: ($) => $.evolve({ open: false }),
    Picked: ($, { value }) => $.evolve({ picked: value }),
  },
  view: (h, model) =>
    HStack(h, { gap: 3, vAlign: "center" }).children(
      DropdownMenu(h, {
        props: {
          open: model.open,
          items: ACTIONS.map(({ value, label }) => ({ value, label })),
        },
        onEmit: {
          RequestedOpen: () => KbdMenuMessage.RequestedOpen(),
          RequestedClose: () => KbdMenuMessage.RequestedClose(),
          Picked: ({ value }) => KbdMenuMessage.Picked({ value }),
          Highlighted: () => undefined,
          RequestedQuery: () => undefined,
          Settled: () => undefined,
        },
        items: ACTIONS.map(({ value, keys }) => ({
          value,
          endContent: Kbd(h, { key: value, keys }),
        })),
        renderTrigger: ({ trigger }) =>
          Button(h, {
            label: "Edit",
            element: trigger({ element: h.button }),
          }),
      }),
      model.picked !== null &&
        Text(h, { type: "supporting" }).children(`Picked ${model.picked}`),
    ),
});
