import { Button } from "astryx-effect/Button.ts";
import { DropdownMenu } from "astryx-effect/DropdownMenu.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Text } from "astryx-effect/Text.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const actions = [
  { value: "rename", label: "Rename" },
  { value: "duplicate", label: "Duplicate" },
  { value: "archive", label: "Archive", disabled: true },
  { value: "trash", label: "Move to Trash" },
];

const DropdownMenuActionsMessage = UiSchema.TaggedEnum({
  RequestedOpen: {},
  RequestedClose: {},
  Picked: { value: Schema.String },
});

export const DropdownMenuActions = Html.component({
  name: "DropdownMenuActions",
  model: Schema.Struct({
    open: Schema.Boolean,
    picked: Schema.NullOr(Schema.String),
  }),
  message: DropdownMenuActionsMessage,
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
        props: { open: model.open, items: actions },
        onEmit: {
          RequestedOpen: () => DropdownMenuActionsMessage.RequestedOpen(),
          RequestedClose: () => DropdownMenuActionsMessage.RequestedClose(),
          Picked: ({ value }) => DropdownMenuActionsMessage.Picked({ value }),
          Highlighted: () => undefined,
          RequestedQuery: () => undefined,
          Settled: () => undefined,
        },
        items: [
          { value: "rename" },
          { value: "duplicate", endContent: "⌘D" },
          { value: "archive" },
          { type: "divider" },
          { value: "trash", variant: "destructive" },
        ],
        renderTrigger: ({ trigger }) =>
          Button(h, {
            label: "Actions",
            element: trigger({ element: h.button }),
          }),
      }),
      model.picked !== null &&
        Text(h, { type: "supporting" }).children(
          `Picked ${actions.find(({ value }) => value === model.picked)?.label ?? model.picked}`,
        ),
    ),
});
