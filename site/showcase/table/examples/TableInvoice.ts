import * as stylex from "@stylexjs/stylex";
import { ComposedTable } from "astryx-effect/ComposedTable.ts";
import { Text } from "astryx-effect/Text.ts";
import type * as Html from "effect/ui/html/Html";

const LINES = [
  { item: "Discovery workshop", hours: 8, amount: "$1,600.00" },
  { item: "Design system audit", hours: 12, amount: "$2,400.00" },
  { item: "Onboarding prototype", hours: 20, amount: "$4,000.00" },
];
const TOTALS = [
  { label: "Subtotal", amount: "$8,000.00" },
  { label: "Tax (8%)", amount: "$640.00" },
];

const styles = stylex.create({ end: { textAlign: "end" } });

export const TableInvoice = <M>(h: Html.H<M>) =>
  ComposedTable(h, {
    "aria-label": "Invoice",
    view: (table) => [
      table
        .header()
        .children(
          table
            .row({ isHeaderRow: true })
            .children(
              table.headerCell().attr("scope", "col").children("Item"),
              table
                .headerCell({ xstyle: styles.end })
                .attr("scope", "col")
                .children("Hours"),
              table
                .headerCell({ xstyle: styles.end })
                .attr("scope", "col")
                .children("Amount"),
            ),
        ),
      table
        .body()
        .children(
          LINES.map(({ item, hours, amount }) =>
            table
              .row()
              .children(
                table.cell().children(item),
                table.cell({ xstyle: styles.end }).children(String(hours)),
                table.cell({ xstyle: styles.end }).children(amount),
              ),
          ),
        ),
      table.footer().children(
        TOTALS.map(({ label, amount }) =>
          table
            .row()
            .children(
              table.cell().attr("colspan", "2").children(label),
              table.cell({ xstyle: styles.end }).children(amount),
            ),
        ),
        table.row().children(
          table
            .cell()
            .attr("colspan", "2")
            .children(Text(h, { type: "label" }).children("Total due")),
          table
            .cell({ xstyle: styles.end })
            .children(Text(h, { type: "label" }).children("$8,640.00")),
        ),
      ),
    ],
  });
