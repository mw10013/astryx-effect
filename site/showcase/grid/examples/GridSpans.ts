import { Card } from "astryx-effect/Card.ts";
import { Grid } from "astryx-effect/Grid.ts";
import { GridSpan } from "astryx-effect/GridSpan.ts";
import { Text } from "astryx-effect/Text.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

export const GridSpans = Html.component({
  name: "GridSpans",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) => {
    const cell = (label: string) =>
      Card(h, { padding: 3 }).children(
        Text(h, { type: "label" }).children(label),
      );
    return Grid(h, {
      columns: 3,
      gap: 3,
      rowHeight: 64,
      width: "100%",
    }).children(
      GridSpan(h, { columns: "full" }).children(cell("Header, the full row")),
      GridSpan(h, { rows: 2 }).children(cell("Sidebar, two rows")),
      GridSpan(h, { columns: 2 }).children(cell("Main, two columns")),
      cell("Detail"),
      cell("Detail"),
    );
  },
});
