import { Button } from "astryx-effect/Button.ts";
import { DropdownMenu } from "astryx-effect/DropdownMenu.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const DropdownMenuRowsMessage = UiSchema.TaggedEnum({
  RequestedOpen: {},
  RequestedClose: {},
  Picked: { value: Schema.String },
});

export const DropdownMenuRows = Html.component({
  name: "DropdownMenuRows",
  model: Schema.Struct({ open: Schema.Boolean, copied: Schema.Boolean }),
  message: DropdownMenuRowsMessage,
}).make({
  init: () => ({ open: false, copied: false }),
  update: {
    RequestedOpen: ($) => $.evolve({ open: true, copied: false }),
    RequestedClose: ($) => $.evolve({ open: false }),
    Picked: ($, { value }) =>
      value === "copy" ? $.evolve({ copied: true }) : $.set($.model),
  },
  view: (h, model) =>
    DropdownMenu(h, {
      props: {
        open: model.open,
        items: [
          { value: "search", label: "Search notes" },
          { value: "export", label: "Export" },
          { value: "copy", label: model.copied ? "Copied" : "Copy link" },
          { value: "docs", label: "Link docs" },
          { value: "github", label: "Astryx on GitHub" },
        ],
      },
      onEmit: {
        RequestedOpen: () => DropdownMenuRowsMessage.RequestedOpen(),
        RequestedClose: () => DropdownMenuRowsMessage.RequestedClose(),
        Picked: ({ value }) => DropdownMenuRowsMessage.Picked({ value }),
        Highlighted: () => undefined,
        RequestedQuery: () => undefined,
        Settled: () => undefined,
      },
      menuWidth: 260,
      items: [
        { value: "search", icon: "search" },
        {
          value: "export",
          icon: "upload",
          description: "Markdown, with its attachments",
        },
        { value: "copy", icon: "copy", hasCloseOnSelect: false },
        { type: "divider" },
        { value: "docs", href: "/components/link" },
        {
          value: "github",
          icon: "externalLink",
          href: "https://github.com/meta/astryx",
          target: "_blank",
        },
      ],
      renderTrigger: ({ trigger }) =>
        Button(h, {
          label: "Note",
          element: trigger({ element: h.button }),
        }),
    }),
});
