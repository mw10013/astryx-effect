import { Button } from "astryx-effect/Button.ts";
import { Tokenizer } from "astryx-effect/Tokenizer.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as Combobox from "effect/ui/kit/Combobox";
import * as UiSchema from "effect/ui/UiSchema";

const PEOPLE = [
  { value: "ada", label: "Ada Lovelace" },
  { value: "alan", label: "Alan Turing" },
  { value: "grace", label: "Grace Hopper" },
];

const TokenizerEndContentMessage = UiSchema.TaggedEnum({
  PickedTo: { value: Combobox.ComboboxValue },
  PickedCc: { value: Combobox.ComboboxValue },
  PressedCc: {},
});

export const TokenizerEndContent = Html.component({
  name: "TokenizerEndContent",
  model: Schema.Struct({
    to: Combobox.ComboboxValue,
    cc: Combobox.ComboboxValue,
    hasCc: Schema.Boolean,
  }),
  message: TokenizerEndContentMessage,
}).make({
  init: () => ({ to: ["ada", "grace"], cc: [], hasCc: false }),
  update: {
    PickedTo: ($, { value }) => $.evolve({ to: () => value }),
    PickedCc: ($, { value }) => $.evolve({ cc: () => value }),
    PressedCc: ($) => $.evolve({ hasCc: true }),
  },
  view: (h, { to, cc, hasCc }) =>
    VStack(h, { gap: 3, width: 360 }).children(
      Tokenizer(h, {
        key: "to",
        label: "To",
        endContent:
          !hasCc &&
          Button(h, {
            label: "Cc",
            variant: "ghost",
            size: "sm",
            onPress: TokenizerEndContentMessage.PressedCc(),
          }),
        props: { items: PEOPLE, value: to },
        onEmit: {
          Picked: ({ value }) => TokenizerEndContentMessage.PickedTo({ value }),
          RequestedInputValue: () => undefined,
        },
      }),
      hasCc &&
        Tokenizer(h, {
          key: "cc",
          label: "Cc",
          hasAutoFocus: true,
          props: { items: PEOPLE, value: cc },
          onEmit: {
            Picked: ({ value }) =>
              TokenizerEndContentMessage.PickedCc({ value }),
            RequestedInputValue: () => undefined,
          },
        }),
    ),
});
