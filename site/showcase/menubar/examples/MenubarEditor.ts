import type { DropdownMenuOption } from "astryx-effect/DropdownMenu.ts";
import { Menubar } from "astryx-effect/Menubar.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const Zoom = Schema.Literals(["100%", "150%"]);

const MenubarEditorMessage = UiSchema.TaggedEnum({
  RequestedOpen: { menu: Schema.String },
  RequestedClose: { menu: Schema.String },
  Picked: { value: Schema.String },
});

const MENUS = [
  {
    label: "File",
    items: [
      { value: "New" },
      { value: "Save", endContent: "⌘S" },
      { type: "divider" },
      { value: "Delete", variant: "destructive" },
    ],
  },
  {
    label: "Edit",
    items: [
      { value: "Undo", endContent: "⌘Z" },
      { value: "Redo", endContent: "⇧⌘Z" },
    ],
  },
  {
    label: "View",
    items: [
      {
        type: "radio-group",
        label: "Zoom",
        items: [{ value: "100%" }, { value: "150%" }],
      },
    ],
  },
] as const satisfies readonly {
  readonly label: string;
  readonly items: readonly DropdownMenuOption[];
}[];

const valuesOf = (option: DropdownMenuOption): readonly string[] =>
  "value" in option
    ? [option.value]
    : option.type === "radio-group"
      ? option.items.map(({ value }) => value)
      : [];

export const MenubarEditor = Html.component({
  name: "MenubarEditor",
  model: Schema.Struct({
    open: Schema.NullOr(Schema.String),
    picked: Schema.NullOr(Schema.String),
    zoom: Zoom,
  }),
  message: MenubarEditorMessage,
}).make({
  init: () => ({ open: null, picked: null, zoom: "100%" }),
  update: {
    RequestedOpen: ($, { menu }) => $.evolve({ open: menu }),
    RequestedClose: ($, { menu }) =>
      $.model.open === menu ? $.evolve({ open: null }) : $.model,
    Picked: ($, { value }) =>
      Schema.is(Zoom)(value)
        ? $.evolve({ zoom: value })
        : $.evolve({ picked: value }),
  },
  view: (h, model) =>
    VStack(h, { gap: 3 }).children(
      Menubar(
        h,
        { label: "Editor", props: {} },
        MENUS.map(({ label, items }) => ({
          label,
          items,
          props: {
            open: model.open === label,
            items: items.flatMap(valuesOf).map((value) => ({
              value,
              label: value,
              checked: value === model.zoom,
              disabled: value === "Redo",
            })),
          },
          onEmit: {
            RequestedOpen: () =>
              MenubarEditorMessage.RequestedOpen({ menu: label }),
            RequestedClose: () =>
              MenubarEditorMessage.RequestedClose({ menu: label }),
            Picked: ({ value }) => MenubarEditorMessage.Picked({ value }),
            Highlighted: () => undefined,
            RequestedQuery: () => undefined,
            Settled: () => undefined,
          },
        })),
      ),
      Text(h, { type: "supporting" }).children(
        `Zoom ${model.zoom}. Last pick: ${model.picked ?? "none"}.`,
      ),
    ),
});
