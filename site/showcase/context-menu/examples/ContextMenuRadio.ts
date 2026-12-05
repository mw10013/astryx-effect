import { Card } from "astryx-effect/Card.ts";
import { ContextMenu } from "astryx-effect/ContextMenu.ts";
import { Text } from "astryx-effect/Text.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const views = [
  { value: "icons", label: "Icons" },
  { value: "list", label: "List" },
  { value: "columns", label: "Columns" },
];

const ContextMenuRadioMessage = UiSchema.TaggedEnum({
  RequestedOpen: {},
  RequestedClose: {},
  PickedView: { value: Schema.String },
});

export const ContextMenuRadio = Html.component({
  name: "ContextMenuRadio",
  model: Schema.Struct({ open: Schema.Boolean, view: Schema.String }),
  message: ContextMenuRadioMessage,
}).make({
  init: () => ({ open: false, view: "icons" }),
  update: {
    RequestedOpen: ($) => $.evolve({ open: true }),
    RequestedClose: ($) => $.evolve({ open: false }),
    PickedView: ($, { value }) => $.evolve({ view: value }),
  },
  view: (h, model) =>
    ContextMenu(h, {
      label: "View options",
      size: "sm",
      props: {
        open: model.open,
        items: views.map((view) => ({
          ...view,
          checked: view.value === model.view,
        })),
      },
      onEmit: {
        RequestedOpen: () => ContextMenuRadioMessage.RequestedOpen(),
        RequestedClose: () => ContextMenuRadioMessage.RequestedClose(),
        Picked: ({ value }) => ContextMenuRadioMessage.PickedView({ value }),
        Highlighted: () => undefined,
        Settled: () => undefined,
      },
      items: [
        {
          type: "radio-group",
          label: "View as",
          items: views.map(({ value }) => ({ value })),
        },
      ],
      children: Card(h, { width: 280, padding: 6 }).children(
        Text(h, { type: "supporting" }).children(
          `Viewing as ${views.find(({ value }) => value === model.view)?.label ?? model.view}. Right-click to change.`,
        ),
      ),
    }),
});
