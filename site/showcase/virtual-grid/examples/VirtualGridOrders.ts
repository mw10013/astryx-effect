import { Badge } from "astryx-effect/Badge.ts";
import { Card } from "astryx-effect/Card.ts";
import { VirtualGrid } from "astryx-effect/VirtualGrid.ts";
import type * as Html from "effect/ui/html/Html";

const COUNT = 10_000;
const CUSTOMERS = ["Ada Lovelace", "Grace Hopper", "Alan Turing"];
const CITIES = ["Lisbon", "Osaka", "Nairobi", "Toronto"];
const DOLLARS = new Intl.NumberFormat("en", {
  style: "currency",
  currency: "USD",
});

export const VirtualGridOrders = <M>(h: Html.H<M>) =>
  Card(h, { padding: 0, width: "100%" }).children(
    VirtualGrid(
      h,
      {
        label: "Orders",
        height: 360,
        props: {
          rows: { count: COUNT, size: 37, initialCount: 12 },
          columns: { size: 140, initialCount: 6 },
        },
      },
      [
        {
          key: "order",
          header: "Order",
          width: 100,
          renderCell: (row) => `#${String(COUNT - row)}`,
        },
        {
          key: "customer",
          header: "Customer",
          width: 180,
          renderCell: (row) => CUSTOMERS[row % CUSTOMERS.length],
        },
        {
          key: "email",
          header: "Email",
          width: 240,
          renderCell: (row) => `customer-${String(COUNT - row)}@example.com`,
        },
        {
          key: "city",
          header: "City",
          renderCell: (row) => CITIES[row % CITIES.length],
        },
        {
          key: "status",
          header: "Status",
          renderCell: (row) =>
            row % 4 === 0
              ? Badge(h, { label: "Pending", variant: "warning" })
              : Badge(h, { label: "Paid", variant: "success" }),
        },
        {
          key: "total",
          header: "Total",
          align: "end",
          renderCell: (row) => DOLLARS.format(((row * 37) % 900) + 12.5),
        },
      ],
    ),
  );
