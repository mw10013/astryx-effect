import { Card } from "astryx-effect/Card.ts";
import { MetadataList } from "astryx-effect/MetadataList.ts";
import { makeSegmentedControl } from "astryx-effect/SegmentedControl.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const DETAILS = [
  { label: "Status", children: "Paid" },
  { label: "Invoice", children: "INV-2041" },
  { label: "Issued", children: "March 4, 2026" },
  { label: "Due", children: "April 3, 2026" },
  { label: "Customer", children: "Ada Lovelace" },
  { label: "Amount", children: "$1,240.00" },
];

const Layout = Schema.Literals(["beside", "above", "columns", "row"]);
const LayoutControl = makeSegmentedControl({ value: Layout });

const MetadataListLayoutsMessage = UiSchema.TaggedEnum({
  PickedLayout: { value: Layout },
});

export const MetadataListLayouts = Html.component({
  name: "MetadataListLayouts",
  model: Schema.Struct({ layout: Layout }),
  message: MetadataListLayoutsMessage,
}).make({
  init: () => ({ layout: "beside" as const }),
  update: ($, { value }) => $.evolve({ layout: () => value }),
  view: (h, model) =>
    VStack(h, { gap: 4, width: "100%", maxWidth: 640 }).children(
      LayoutControl(
        h,
        {
          key: "layout",
          label: "Layout",
          props: { value: model.layout },
          onEmit: {
            Picked: ({ value }) =>
              MetadataListLayoutsMessage.PickedLayout({ value }),
          },
        },
        [
          { value: "beside", label: "Labels beside" },
          { value: "above", label: "Labels above" },
          { value: "columns", label: "Two columns" },
          { value: "row", label: "Row" },
        ],
      ),
      Card(h, {}).children(
        MetadataList(
          h,
          model.layout === "beside"
            ? { label: { width: 120 } }
            : model.layout === "above"
              ? { label: { position: "top" } }
              : model.layout === "columns"
                ? { columns: 2, label: { position: "start" } }
                : { orientation: "horizontal" },
          DETAILS,
        ),
      ),
    ),
});
