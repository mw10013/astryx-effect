import { Card } from "astryx-effect/Card.ts";
import { ContextMenu } from "astryx-effect/ContextMenu.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const actions = [
  { value: "rename", label: "Rename" },
  { value: "duplicate", label: "Duplicate" },
  { value: "archive", label: "Archive", disabled: true },
  { value: "trash", label: "Move to Trash" },
];

const ContextMenuActionsMessage = UiSchema.TaggedEnum({
  RequestedOpen: {},
  RequestedClose: {},
  Picked: { value: Schema.String },
});

export const ContextMenuActions = Html.component({
  name: "ContextMenuActions",
  model: Schema.Struct({
    open: Schema.Boolean,
    picked: Schema.NullOr(Schema.String),
  }),
  message: ContextMenuActionsMessage,
}).make({
  init: () => ({ open: false, picked: null }),
  update: {
    RequestedOpen: ($) => $.evolve({ open: true }),
    RequestedClose: ($) => $.evolve({ open: false }),
    Picked: ($, { value }) => $.evolve({ picked: value }),
  },
  view: (h, model) =>
    ContextMenu(h, {
      presentation: "auto",
      label: "Folder actions",
      props: { open: model.open, items: actions },
      onEmit: {
        RequestedOpen: () => ContextMenuActionsMessage.RequestedOpen(),
        RequestedClose: () => ContextMenuActionsMessage.RequestedClose(),
        Picked: ({ value }) => ContextMenuActionsMessage.Picked({ value }),
        Highlighted: () => undefined,
        Settled: () => undefined,
      },
      items: [
        { value: "rename" },
        { value: "duplicate", endContent: "⌘D" },
        { value: "archive" },
        { type: "divider" },
        { value: "trash", variant: "destructive" },
      ],
      children: Card(h, { width: 280, padding: 6 }).children(
        VStack(h, { gap: 1, hAlign: "center" }).children(
          Text(h, { weight: "semibold" }).children("model-001"),
          Text(h, { type: "supporting" }).children(
            model.picked === null
              ? "Right-click, or focus and press Shift+F10"
              : `Picked ${actions.find(({ value }) => value === model.picked)?.label ?? model.picked}`,
          ),
        ),
      ),
    }),
});
