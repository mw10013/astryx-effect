import { Button } from "astryx-effect/Button.ts";
import { ButtonGroup } from "astryx-effect/ButtonGroup.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const ACTIONS = [
  { value: "copy", label: "Copy" },
  { value: "cut", label: "Cut" },
  { value: "paste", label: "Paste", disabled: true },
];

const ButtonGroupActionsMessage = UiSchema.TaggedEnum({
  PressedAction: { label: Schema.String },
});

export const ButtonGroupActions = Html.component({
  name: "ButtonGroupActions",
  model: Schema.Struct({ last: Schema.optional(Schema.String) }),
  message: ButtonGroupActionsMessage,
}).make({
  init: () => ({}),
  update: ($, { label }) => $.evolve({ last: () => label }),
  view: (h, model) =>
    VStack(h, { gap: 3, hAlign: "center" }).children(
      ButtonGroup(
        h,
        {
          label: "Clipboard",
          props: {
            items: ACTIONS.map(({ value, disabled }) => ({ value, disabled })),
          },
        },
        (member) =>
          ACTIONS.map(({ value, label }) =>
            Button(h, {
              label,
              buttonGroup: member(value),
              onPress: ButtonGroupActionsMessage.PressedAction({ label }),
            }),
          ),
      ),
      Text(h, { type: "supporting" }).children(
        model.last === undefined
          ? "Nothing pressed yet"
          : `Pressed ${model.last}`,
      ),
    ),
});
