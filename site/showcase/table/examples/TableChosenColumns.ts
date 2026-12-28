import { MultiSelector } from "astryx-effect/MultiSelector.ts";
import { pixel, proportional, Table } from "astryx-effect/Table.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as Combobox from "effect/ui/kit/Combobox";
import * as UiSchema from "effect/ui/UiSchema";

const SHIPMENTS = [
  {
    id: "SH-2041",
    destination: "Rotterdam",
    carrier: "Northline",
    weight: "18.4 t",
    arrives: "Mar 4",
  },
  {
    id: "SH-2042",
    destination: "Valparaíso",
    carrier: "Pacific Freight",
    weight: "6.2 t",
    arrives: "Mar 9",
  },
  {
    id: "SH-2043",
    destination: "Busan",
    carrier: "Northline",
    weight: "22.0 t",
    arrives: "Mar 12",
  },
];

const COLUMNS = [
  { key: "id", header: "Shipment", width: pixel(110) },
  { key: "destination", header: "Destination", width: proportional(2) },
  { key: "carrier", header: "Carrier", width: proportional(2) },
  { key: "weight", header: "Weight", width: pixel(90), align: "end" },
  { key: "arrives", header: "Arrives", width: proportional(1) },
] as const;

const TableChosenColumnsMessage = UiSchema.TaggedEnum({
  Picked: { value: Combobox.ComboboxValue },
  Resized: { widths: Schema.Record(Schema.String, Schema.Number) },
});

export const TableChosenColumns = Html.component({
  name: "TableChosenColumns",
  model: Schema.Struct({
    shown: Combobox.ComboboxValue,
    widths: Schema.Record(Schema.String, Schema.Number),
  }),
  message: TableChosenColumnsMessage,
}).make({
  init: () => ({
    shown: ["id", "destination", "carrier", "arrives"],
    widths: {},
  }),
  update: {
    Picked: ($, { value }) => $.evolve({ shown: () => value }),
    Resized: ($, { widths }) =>
      $.evolve({ widths: (current) => ({ ...current, ...widths }) }),
  },
  view: (h, { shown, widths }) =>
    VStack(h, { gap: 3, width: "100%" }).children(
      MultiSelector(h, {
        label: "Columns",
        options: COLUMNS.map(({ key, header }) => ({
          value: key,
          label: header,
        })),
        triggerDisplay: "labels",
        props: { value: shown },
        onEmit: {
          Picked: ({ value }) => TableChosenColumnsMessage.Picked({ value }),
          RequestedInputValue: () => undefined,
        },
      }),
      Table(h, {
        data: SHIPMENTS,
        idKey: "id",
        dividers: "grid",
        "aria-label": "Shipments",
        columns: COLUMNS,
        columnSettings: {
          activeColumnKeys: COLUMNS.map(({ key }) => key).filter((key) =>
            shown?.includes(key),
          ),
        },
        columnResize: {
          columnWidths: widths,
          onColumnResizeEnd: (next) =>
            TableChosenColumnsMessage.Resized({ widths: next }),
          minWidth: 80,
        },
      }),
    ),
});
