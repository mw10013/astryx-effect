import { Button } from "astryx-effect/Button.ts";
import { DropdownMenu } from "astryx-effect/DropdownMenu.ts";
import { svg } from "astryx-effect/glyph.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import { Plus as PlusSvg } from "lucide-static";

const Plus = svg(PlusSvg);

const FOLDERS = [
  "Archive",
  "Budgets",
  "Contracts",
  "Design",
  "Hiring",
  "Invoices",
  "Legal",
  "Meeting notes",
  "Onboarding",
  "Research",
  "Roadmap",
  "Travel",
];

const DropdownMenuHeaderMessage = UiSchema.TaggedEnum({
  RequestedMenu: { open: Schema.Boolean },
  Moved: { folder: Schema.String },
  Created: {},
});

export const DropdownMenuHeader = Html.component({
  name: "DropdownMenuHeader",
  model: Schema.Struct({
    open: Schema.Boolean,
    folders: Schema.Array(Schema.String),
    folder: Schema.String,
  }),
  message: DropdownMenuHeaderMessage,
}).make({
  init: () => ({ open: false, folders: FOLDERS, folder: "Research" }),
  update: {
    RequestedMenu: ($, { open }) => $.evolve({ open }),
    Moved: ($, { folder }) => $.evolve({ folder }),
    Created: ($) => {
      const folder = `Folder ${String($.model.folders.length + 1)}`;
      return $.evolve({ folders: (all) => [...all, folder], folder });
    },
  },
  view: (h, model) => {
    const note = (text: string) =>
      VStack(h, { paddingInline: 2, paddingBlock: 1 }).children(
        Text(h, { type: "supporting" }).children(text),
      );
    return HStack(h, { gap: 3, vAlign: "center" }).children(
      DropdownMenu(h, {
        props: {
          open: model.open,
          items: [
            ...model.folders.map((name) => ({ value: name, label: name })),
            { value: "create", label: "Create folder" },
          ],
        },
        onEmit: {
          RequestedOpen: () =>
            DropdownMenuHeaderMessage.RequestedMenu({ open: true }),
          RequestedClose: () =>
            DropdownMenuHeaderMessage.RequestedMenu({ open: false }),
          Picked: ({ value }) =>
            value === "create"
              ? DropdownMenuHeaderMessage.Created()
              : DropdownMenuHeaderMessage.Moved({ folder: value }),
          Highlighted: () => undefined,
          RequestedQuery: () => undefined,
          Settled: () => undefined,
        },
        menuWidth: 220,
        header: note("Move “Q3 plan” to"),
        footerItems: [{ value: "create", icon: Plus }],
        footer: note(`${String(model.folders.length)} folders`),
        renderTrigger: ({ trigger }) =>
          Button(h, {
            label: "Move",
            element: trigger({ element: h.button }),
          }),
      }),
      Text(h, { type: "supporting" }).children(`In ${model.folder}`),
    );
  },
});
