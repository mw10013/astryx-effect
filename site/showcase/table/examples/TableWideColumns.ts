import { Card } from "astryx-effect/Card.ts";
import { pixel, Table } from "astryx-effect/Table.ts";
import type * as Html from "effect/ui/html/Html";

const SITES = ["Dublin", "Nairobi", "Osaka", "Porto", "Quito"];
const DAYS = Array.from({ length: 365 }, (_, day) => ({
  key: `day-${String(day + 1)}`,
  header: `Day ${String(day + 1)}`,
  width: pixel(80),
  align: "end" as const,
}));

const READINGS = SITES.map((site, row) => ({
  site,
  ...Object.fromEntries(
    DAYS.map(({ key }, day) => [
      key,
      String(180 + ((day * 37 + row * 53) % 140)),
    ]),
  ),
}));

export const TableWideColumns = <M>(h: Html.H<M>) =>
  Card(h, { width: "100%", padding: 0 }).children(
    Table(h, {
      data: READINGS,
      idKey: "site",
      dividers: "columns",
      "aria-label": "Energy use by day, in kilowatt-hours",
      stickyColumns: { startKeys: ["site"] },
      virtualization: { columns: { initialViewportWidth: 600 } },
      columns: [{ key: "site", header: "Site", width: pixel(110) }, ...DAYS],
    }),
  );
