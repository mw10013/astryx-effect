import { Button } from "astryx-effect/Button.ts";
import { ButtonGroup } from "astryx-effect/ButtonGroup.ts";
import { DropdownMenu } from "astryx-effect/DropdownMenu.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { IconButton } from "astryx-effect/IconButton.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const OTHERS = [
  { value: "Saved a copy", label: "Save a copy" },
  { value: "Saved as a draft", label: "Save as a draft" },
];

const ButtonGroupSplitMessage = UiSchema.TaggedEnum({
  PressedSave: {},
  RequestedOpen: {},
  RequestedClose: {},
  Picked: { value: Schema.String },
});

export const ButtonGroupSplit = Html.component({
  name: "ButtonGroupSplit",
  model: Schema.Struct({ open: Schema.Boolean, status: Schema.String }),
  message: ButtonGroupSplitMessage,
}).make({
  init: () => ({ open: false, status: "Not saved" }),
  update: {
    PressedSave: ($) => $.evolve({ status: "Saved" }),
    RequestedOpen: ($) => $.evolve({ open: true }),
    RequestedClose: ($) => $.evolve({ open: false }),
    Picked: ($, { value }) => $.evolve({ status: value }),
  },
  view: (h, model) =>
    VStack(h, { gap: 3, hAlign: "center" }).children(
      ButtonGroup(
        h,
        {
          label: "Save",
          props: { items: [{ value: "save" }, { value: "more" }] },
        },
        (member) => [
          Button(h, {
            label: "Save",
            variant: "primary",
            buttonGroup: member("save"),
            onPress: ButtonGroupSplitMessage.PressedSave(),
          }),
          DropdownMenu(h, {
            menuWidth: "max-content",
            props: {
              open: model.open,
              align: "end",
              items: OTHERS,
              disabled: member("more").isDisabled,
            },
            onEmit: {
              RequestedOpen: () => ButtonGroupSplitMessage.RequestedOpen(),
              RequestedClose: () => ButtonGroupSplitMessage.RequestedClose(),
              Picked: ({ value }) => ButtonGroupSplitMessage.Picked({ value }),
              Highlighted: () => undefined,
              RequestedQuery: () => undefined,
              Settled: () => undefined,
            },
            renderTrigger: ({ trigger }) =>
              IconButton(h, {
                label: "More ways to save",
                variant: "primary",
                icon: Icon(h, { icon: "chevronDown" }),
                buttonGroup: member("more"),
                element: trigger({ element: h.button }),
              }),
          }),
        ],
      ),
      Text(h, { type: "supporting" }).children(model.status),
    ),
});
