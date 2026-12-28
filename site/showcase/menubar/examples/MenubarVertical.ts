import { HStack } from "astryx-effect/HStack.ts";
import { Menubar } from "astryx-effect/Menubar.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const MENUS = [
  { label: "Insert", items: ["Image", "Table", "Link"] },
  { label: "Format", items: ["Bold", "Italic"] },
  { label: "Review", items: ["Comment"] },
];

const MenubarVerticalMessage = UiSchema.TaggedEnum({
  RequestedOpen: { menu: Schema.String },
  RequestedClose: { menu: Schema.String },
});

export const MenubarVertical = Html.component({
  name: "MenubarVertical",
  model: Schema.Struct({ open: Schema.NullOr(Schema.String) }),
  message: MenubarVerticalMessage,
}).make({
  init: () => ({ open: null }),
  update: {
    RequestedOpen: ($, { menu }) => $.evolve({ open: menu }),
    RequestedClose: ($, { menu }) =>
      $.model.open === menu ? $.evolve({ open: null }) : $.model,
  },
  view: (h, model) =>
    HStack(h).children(
      Menubar(
        h,
        { label: "Blocks", props: { orientation: "vertical" } },
        MENUS.map(({ label, items }) => ({
          label,
          props: {
            open: model.open === label,
            disabled: label === "Review",
            items: items.map((item) => ({ value: item, label: item })),
          },
          onEmit: {
            RequestedOpen: () =>
              MenubarVerticalMessage.RequestedOpen({ menu: label }),
            RequestedClose: () =>
              MenubarVerticalMessage.RequestedClose({ menu: label }),
            Picked: () => undefined,
            Highlighted: () => undefined,
            RequestedQuery: () => undefined,
            Settled: () => undefined,
          },
        })),
      ),
    ),
});
