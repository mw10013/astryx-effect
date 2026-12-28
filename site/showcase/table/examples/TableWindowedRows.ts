import { Card } from "astryx-effect/Card.ts";
import { pixel, proportional, Table } from "astryx-effect/Table.ts";
import type * as Html from "effect/ui/html/Html";

const ACTIONS = [
  "Signed in",
  "Changed the billing address",
  "Invited a teammate",
  "Exported the usage report",
  "Rotated an API key after the 90-day reminder, then revoked the old one",
];
const PEOPLE = ["Ada Lovelace", "Grace Hopper", "Alan Turing"];

const EVENTS = Array.from({ length: 5000 }, (_, index) => ({
  id: String(5000 - index),
  person: PEOPLE[index % PEOPLE.length] ?? "",
  action: ACTIONS[(index * 7) % ACTIONS.length] ?? "",
}));

export const TableWindowedRows = <M>(h: Html.H<M>) =>
  Card(h, { width: "100%", height: 360, padding: 0 }).children(
    Table(h, {
      data: EVENTS,
      idKey: "id",
      density: "compact",
      hasHover: true,
      accessibility: "grid",
      "aria-label": "Audit log",
      virtualization: { rows: { rowHeight: 29, initialViewportHeight: 360 } },
      columns: [
        { key: "id", header: "Event", width: pixel(72), align: "end" },
        { key: "person", header: "Person", width: proportional(1) },
        { key: "action", header: "Action", width: proportional(2) },
      ],
    }),
  );
