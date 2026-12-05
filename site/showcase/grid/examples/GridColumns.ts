import { Card } from "astryx-effect/Card.ts";
import { Grid } from "astryx-effect/Grid.ts";
import { SegmentedControl } from "astryx-effect/SegmentedControl.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const COUNTS = ["2", "3", "4"] as const;

const GridColumnsMessage = UiSchema.TaggedEnum({
  PickedColumns: { value: Schema.String },
});

export const GridColumns = Html.component({
  name: "GridColumns",
  model: Schema.Struct({ columns: Schema.Number }),
  message: GridColumnsMessage,
}).make({
  init: () => ({ columns: 3 }),
  update: ($, { value }) => $.evolve({ columns: () => Number(value) }),
  view: (h, model) =>
    VStack(h, { gap: 4, width: "100%" }).children(
      SegmentedControl(
        h,
        {
          label: "Columns",
          props: { value: String(model.columns) },
          onEmit: {
            Picked: ({ value }) => GridColumnsMessage.PickedColumns({ value }),
          },
        },
        COUNTS.map((count) => ({ value: count, label: count })),
      ),
      Grid(h, { columns: model.columns, gap: 3 }).children(
        ...Array.from({ length: 6 }, (_, index) =>
          Card(h, { padding: 3 }).children(
            Text(h, { type: "label" }).children(`Item ${String(index + 1)}`),
          ),
        ),
      ),
    ),
});
