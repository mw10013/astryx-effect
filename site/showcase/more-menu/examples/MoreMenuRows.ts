import { HStack } from "astryx-effect/HStack.ts";
import { MoreMenu } from "astryx-effect/MoreMenu.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const products = ["Wool scarf", "Linen shirt", "Canvas tote"];

const actions = [
  { value: "restock", label: "Restock" },
  { value: "delete", label: "Delete" },
];

const MoreMenuRowsMessage = UiSchema.TaggedEnum({
  RequestedMenu: { product: Schema.NullOr(Schema.String) },
  Picked: { product: Schema.String, value: Schema.String },
});

export const MoreMenuRows = Html.component({
  name: "MoreMenuRows",
  model: Schema.Struct({
    open: Schema.NullOr(Schema.String),
    picked: Schema.NullOr(Schema.String),
  }),
  message: MoreMenuRowsMessage,
}).make({
  init: () => ({ open: null, picked: null }),
  update: {
    RequestedMenu: ($, { product }) => $.evolve({ open: product }),
    Picked: ($, { product, value }) =>
      $.evolve({ picked: `${value} ${product}` }),
  },
  view: (h, model) =>
    VStack(h, { gap: 2 }).children(
      products.map((product) =>
        HStack(h, { gap: 3, vAlign: "center" }).children(
          Text(h, {}).children(product),
          MoreMenu(h, {
            key: product,
            label: `Actions for ${product}`,
            size: "sm",
            props: {
              open: model.open === product,
              items: actions,
              align: "end",
            },
            onEmit: {
              RequestedOpen: () =>
                MoreMenuRowsMessage.RequestedMenu({ product }),
              RequestedClose: () =>
                MoreMenuRowsMessage.RequestedMenu({ product: null }),
              Picked: ({ value }) =>
                MoreMenuRowsMessage.Picked({ product, value }),
              Highlighted: () => undefined,
              RequestedQuery: () => undefined,
              Settled: () => undefined,
            },
            items: [
              { value: "restock" },
              { type: "divider" },
              { value: "delete", variant: "destructive" },
            ],
          }),
        ),
      ),
      model.picked !== null &&
        Text(h, { type: "supporting" }).children(model.picked),
    ),
});
