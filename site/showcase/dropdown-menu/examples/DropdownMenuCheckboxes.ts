import { Button } from "astryx-effect/Button.ts";
import { DropdownMenu } from "astryx-effect/DropdownMenu.ts";
import { svg } from "astryx-effect/glyph.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Text } from "astryx-effect/Text.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import {
  Grid3x3 as GridSvg,
  Magnet as MagnetSvg,
  Ruler as RulerSvg,
} from "lucide-static";

const Grid = svg(GridSvg);
const Magnet = svg(MagnetSvg);
const Ruler = svg(RulerSvg);

const ROWS = [
  { value: "grid", label: "Show grid" },
  { value: "rulers", label: "Show rulers" },
  { value: "snap", label: "Snap to grid" },
];

const DropdownMenuCheckboxesMessage = UiSchema.TaggedEnum({
  RequestedMenu: { open: Schema.Boolean },
  Toggled: { value: Schema.String, checked: Schema.Boolean },
  ZoomedToFit: {},
});

export const DropdownMenuCheckboxes = Html.component({
  name: "DropdownMenuCheckboxes",
  model: Schema.Struct({
    open: Schema.Boolean,
    checked: Schema.Array(Schema.String),
    zoom: Schema.Number,
  }),
  message: DropdownMenuCheckboxesMessage,
}).make({
  init: () => ({ open: false, checked: ["grid"], zoom: 140 }),
  update: {
    RequestedMenu: ($, { open }) => $.evolve({ open }),
    Toggled: ($, { value, checked }) =>
      $.evolve({
        checked: (all) =>
          checked ? [...all, value] : all.filter((name) => name !== value),
      }),
    ZoomedToFit: ($) => $.evolve({ zoom: 100 }),
  },
  view: (h, model) =>
    HStack(h, { gap: 3, vAlign: "center" }).children(
      DropdownMenu(h, {
        props: {
          open: model.open,
          items: [
            ...ROWS.map((row) => ({
              ...row,
              checked: model.checked.includes(row.value),
            })),
            { value: "fit", label: "Zoom to fit" },
          ],
        },
        onEmit: {
          RequestedOpen: () =>
            DropdownMenuCheckboxesMessage.RequestedMenu({ open: true }),
          RequestedClose: () =>
            DropdownMenuCheckboxesMessage.RequestedMenu({ open: false }),
          Picked: ({ value, checked }) =>
            checked === undefined
              ? DropdownMenuCheckboxesMessage.ZoomedToFit()
              : DropdownMenuCheckboxesMessage.Toggled({ value, checked }),
          Highlighted: () => undefined,
          RequestedQuery: () => undefined,
          Settled: () => undefined,
        },
        items: [
          {
            type: "group",
            title: "Canvas",
            items: [
              { type: "checkbox", value: "grid", icon: Grid, endContent: "⌘'" },
              {
                type: "checkbox",
                value: "rulers",
                icon: Ruler,
                endContent: "⇧R",
              },
              { type: "checkbox", value: "snap", icon: Magnet },
            ],
          },
          { type: "divider" },
          {
            type: "group",
            title: "Zoom",
            items: [{ value: "fit", endContent: "⇧1" }],
          },
        ],
        renderTrigger: ({ trigger }) =>
          Button(h, {
            label: "View",
            element: trigger({ element: h.button }),
          }),
      }),
      Text(h, { type: "supporting" }).children(
        `${String(model.zoom)}%, ${String(model.checked.length)} of ${String(ROWS.length)} aids on`,
      ),
    ),
});
