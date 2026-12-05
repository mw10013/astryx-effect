import { Card } from "astryx-effect/Card.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Link } from "astryx-effect/Link.ts";
import { ProgressBar } from "astryx-effect/ProgressBar.ts";
import { pixel, proportional, Table } from "astryx-effect/Table.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

const PAGES = [
  { id: "1", page: "/home", views: 8420, newUsers: "62.3%", avgTime: "3:42" },
  {
    id: "2",
    page: "/products",
    views: 6150,
    newUsers: "45.1%",
    avgTime: "4:15",
  },
  {
    id: "3",
    page: "/pricing",
    views: 4830,
    newUsers: "38.7%",
    avgTime: "2:58",
  },
  { id: "4", page: "/blog", views: 3920, newUsers: "71.4%", avgTime: "5:30" },
  { id: "5", page: "/docs", views: 3410, newUsers: "29.8%", avgTime: "6:12" },
];
const MAX_VIEWS = Math.max(...PAGES.map(({ views }) => views));

export const TableTopPages = Html.component({
  name: "TableTopPages",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    Card(h, { width: "100%" }).children(
      HStack(h, {
        hAlign: "between",
        vAlign: "center",
        paddingBlockEnd: 6,
      }).children(
        Heading(h, { level: 4, accessibilityLevel: 3 }).children("Top pages"),
        Link(h, { href: "#top-pages" }, "All pages"),
      ),
      Table(h, {
        data: PAGES,
        idKey: "id",
        density: "compact",
        dividers: "rows",
        hasHover: true,
        columns: [
          { key: "page", header: "Page", width: pixel(160) },
          {
            key: "views",
            header: "Views",
            width: proportional(1),
            renderCell: (item) =>
              VStack(h, { gap: 1 }).children(
                ProgressBar(h, {
                  key: item.id,
                  label: `${item.page} views`,
                  isLabelHidden: true,
                  props: { value: item.views, max: MAX_VIEWS },
                }),
                Text(h, { type: "supporting" }).children(
                  `${item.views.toLocaleString("en-US")} views`,
                ),
              ),
          },
          { key: "newUsers", header: "New Users", width: pixel(120) },
          { key: "avgTime", header: "Avg. Time", width: pixel(120) },
        ],
      }),
    ),
});
