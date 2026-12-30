import { HStack } from "astryx-effect/HStack.ts";
import { MoreMenu } from "astryx-effect/MoreMenu.ts";
import { Text } from "astryx-effect/Text.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const actions = [
  { value: "edit", label: "Edit" },
  { value: "duplicate", label: "Duplicate" },
  { value: "archive", label: "Archive", disabled: true },
  { value: "delete", label: "Delete" },
];

const MoreMenuActionsMessage = UiSchema.TaggedEnum({
  RequestedOpen: {},
  RequestedClose: {},
  Picked: { value: Schema.String },
});

export const MoreMenuActions = Html.component({
  name: "MoreMenuActions",
  model: Schema.Struct({
    open: Schema.Boolean,
    picked: Schema.NullOr(Schema.String),
  }),
  message: MoreMenuActionsMessage,
}).make({
  init: () => ({ open: false, picked: null }),
  update: {
    RequestedOpen: ($) => $.evolve({ open: true }),
    RequestedClose: ($) => $.evolve({ open: false }),
    Picked: ($, { value }) => $.evolve({ picked: value }),
  },
  view: (h, model) =>
    HStack(h, { gap: 3, vAlign: "center" }).children(
      MoreMenu(h, {
        presentation: "auto",
        props: { open: model.open, items: actions },
        onEmit: {
          RequestedOpen: () => MoreMenuActionsMessage.RequestedOpen(),
          RequestedClose: () => MoreMenuActionsMessage.RequestedClose(),
          Picked: ({ value }) => MoreMenuActionsMessage.Picked({ value }),
          Highlighted: () => undefined,
          RequestedQuery: () => undefined,
          Settled: () => undefined,
        },
        items: [
          { value: "edit" },
          { value: "duplicate", endContent: "⌘D" },
          { value: "archive" },
          { type: "divider" },
          { value: "delete", variant: "destructive" },
        ],
      }),
      model.picked !== null &&
        Text(h, { type: "supporting" }).children(
          `Picked ${actions.find(({ value }) => value === model.picked)?.label ?? model.picked}`,
        ),
    ),
});
