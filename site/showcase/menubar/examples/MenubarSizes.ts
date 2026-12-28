import { Menubar } from "astryx-effect/Menubar.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const SIZES = ["sm", "md", "lg"] as const;
const MENUS = [
  { label: "File", items: ["New", "Open", "Save"] },
  { label: "Edit", items: ["Undo", "Redo"] },
];

const MenubarSizesMessage = UiSchema.TaggedEnum({
  RequestedOpen: { menu: Schema.String },
  RequestedClose: { menu: Schema.String },
});

export const MenubarSizes = Html.component({
  name: "MenubarSizes",
  model: Schema.Struct({ open: Schema.NullOr(Schema.String) }),
  message: MenubarSizesMessage,
}).make({
  init: () => ({ open: null }),
  update: {
    RequestedOpen: ($, { menu }) => $.evolve({ open: menu }),
    RequestedClose: ($, { menu }) =>
      $.model.open === menu ? $.evolve({ open: null }) : $.model,
  },
  view: (h, model) =>
    VStack(h, { gap: 4 }).children(
      SIZES.map((size) =>
        Menubar(
          h,
          { key: size, label: `Size ${size}`, size, props: {} },
          MENUS.map(({ label, items }) => {
            const menu = `${size} ${label}`;
            return {
              label,
              props: {
                open: model.open === menu,
                items: items.map((item) => ({ value: item, label: item })),
              },
              onEmit: {
                RequestedOpen: () =>
                  MenubarSizesMessage.RequestedOpen({ menu }),
                RequestedClose: () =>
                  MenubarSizesMessage.RequestedClose({ menu }),
                Picked: () => undefined,
                Highlighted: () => undefined,
                RequestedQuery: () => undefined,
                Settled: () => undefined,
              },
            };
          }),
        ),
      ),
    ),
});
