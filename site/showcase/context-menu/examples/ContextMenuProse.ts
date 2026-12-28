import { ContextMenu } from "astryx-effect/ContextMenu.ts";
import { Text } from "astryx-effect/Text.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const ContextMenuProseMessage = UiSchema.TaggedEnum({
  RequestedMenu: { open: Schema.Boolean },
  Toggled: { value: Schema.String, checked: Schema.Boolean },
});

export const ContextMenuProse = Html.component({
  name: "ContextMenuProse",
  model: Schema.Struct({
    open: Schema.Boolean,
    checked: Schema.Array(Schema.String),
  }),
  message: ContextMenuProseMessage,
}).make({
  init: () => ({ open: false, checked: ["watch"] }),
  update: {
    RequestedMenu: ($, { open }) => $.evolve({ open }),
    Toggled: ($, { value, checked }) =>
      $.evolve({
        checked: (all) =>
          checked ? [...all, value] : all.filter((name) => name !== value),
      }),
  },
  view: (h, model) =>
    Text(h, { as: "div" }).children(
      "The export fails on large files, as ",
      ContextMenu(h, {
        triggerAs: "span",
        label: "Issue 482",
        props: {
          open: model.open,
          items: [
            { value: "open", label: "Open issue" },
            {
              value: "watch",
              label: "Watch",
              checked: model.checked.includes("watch"),
            },
            {
              value: "pin",
              label: "Pin to sidebar",
              checked: model.checked.includes("pin"),
            },
          ],
        },
        onEmit: {
          RequestedOpen: () =>
            ContextMenuProseMessage.RequestedMenu({ open: true }),
          RequestedClose: () =>
            ContextMenuProseMessage.RequestedMenu({ open: false }),
          Picked: ({ value, checked }) =>
            checked === undefined
              ? undefined
              : ContextMenuProseMessage.Toggled({ value, checked }),
          Highlighted: () => undefined,
          Settled: () => undefined,
        },
        items: [
          { value: "open", href: "#issue-482" },
          {
            type: "group",
            title: "Follow",
            items: [
              { type: "checkbox", value: "watch" },
              { type: "checkbox", value: "pin" },
            ],
          },
        ],
        children: Text(h, { weight: "semibold" }).children("issue 482"),
      }),
      model.checked.includes("watch")
        ? " reports. You are watching it."
        : " reports. You are not watching it.",
    ),
});
