import { Card } from "astryx-effect/Card.ts";
import {
  VirtualGrid,
  type VirtualGridColumn,
} from "astryx-effect/VirtualGrid.ts";
import type * as Html from "effect/ui/html/Html";

const DAYS = Array.from(
  { length: 365 },
  (_, day): VirtualGridColumn<never> => ({
    key: `day-${String(day)}`,
    header: `Day ${String(day + 1)}`,
    align: "end",
    renderCell: (store) => String((store * 31 + day * 17) % 400),
  }),
);

export const VirtualGridDays = <M>(h: Html.H<M>) =>
  Card(h, { padding: 0, width: "100%" }).children(
    VirtualGrid(
      h,
      {
        label: "Sales by day",
        height: 320,
        density: "compact",
        dividers: "grid",
        props: {
          rows: { count: 2000, size: 29, initialCount: 12 },
          columns: { size: 80, initialCount: 12 },
        },
      },
      [
        {
          key: "store",
          header: "Store",
          width: 120,
          renderCell: (store) => `Store ${String(store + 1)}`,
        },
        ...DAYS,
      ],
    ),
  );
