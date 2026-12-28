import { Card } from "astryx-effect/Card.ts";
import { pixel, Table } from "astryx-effect/Table.ts";
import type * as Html from "effect/ui/html/Html";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** Units sold in each month, in thousands. */
const REGIONS = [
  {
    region: "North America",
    units: [42, 39, 47, 51, 55, 58, 61, 57, 60, 66, 81, 94],
  },
  { region: "Europe", units: [36, 35, 38, 41, 40, 44, 39, 33, 46, 49, 63, 72] },
  {
    region: "Asia Pacific",
    units: [28, 34, 31, 35, 38, 41, 45, 47, 46, 52, 68, 59],
  },
  {
    region: "Latin America",
    units: [12, 13, 15, 14, 17, 18, 18, 21, 20, 23, 31, 35],
  },
];

const thousands = (units: number) => `${String(units)}k`;

export const TablePinnedColumns = <M>(h: Html.H<M>) =>
  Card(h, { width: "100%" }).children(
    Table(h, {
      data: REGIONS,
      idKey: "region",
      hasHover: true,
      "aria-label": "Units sold by region and month",
      stickyColumns: { startKeys: ["region"], endKeys: ["total"] },
      columns: [
        { key: "region", header: "Region", width: pixel(136) },
        ...MONTHS.map((month, index) => ({
          key: month,
          header: month,
          width: pixel(80),
          align: "end" as const,
          renderCell: ({ units }: (typeof REGIONS)[number]) =>
            thousands(units[index] ?? 0),
        })),
        {
          key: "total",
          header: "Total",
          width: pixel(80),
          align: "end",
          renderCell: ({ units }) =>
            thousands(units.reduce((sum, value) => sum + value, 0)),
        },
      ],
    }),
  );
