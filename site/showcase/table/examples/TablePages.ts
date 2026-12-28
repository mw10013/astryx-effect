import {
  paginateTableData,
  pixel,
  proportional,
  Table,
} from "astryx-effect/Table.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const CITIES = [
  { name: "Tokyo", country: "Japan", population: "37.0m" },
  { name: "Delhi", country: "India", population: "33.8m" },
  { name: "Shanghai", country: "China", population: "29.9m" },
  { name: "Dhaka", country: "Bangladesh", population: "23.9m" },
  { name: "São Paulo", country: "Brazil", population: "22.8m" },
  { name: "Cairo", country: "Egypt", population: "22.6m" },
  { name: "Mexico City", country: "Mexico", population: "22.5m" },
  { name: "Beijing", country: "China", population: "22.2m" },
  { name: "Mumbai", country: "India", population: "21.7m" },
  { name: "Osaka", country: "Japan", population: "19.0m" },
  { name: "Chongqing", country: "China", population: "17.8m" },
  { name: "Karachi", country: "Pakistan", population: "17.6m" },
];
const PAGE_SIZE = 5;

export const TablePages = Html.component({
  name: "TablePages",
  model: Schema.Struct({ page: Schema.Number }),
  message: UiSchema.TaggedEnum({ ChangedPage: { page: Schema.Number } }),
}).make({
  init: () => ({ page: 1 }),
  update: ($, { page }) => $.evolve({ page: () => page }),
  view: (h, { page }) =>
    Table(h, {
      data: paginateTableData(CITIES, page, PAGE_SIZE),
      idKey: "name",
      "aria-label": "Largest cities",
      rowIndex: {},
      pagination: {
        page,
        pageSize: PAGE_SIZE,
        totalItems: CITIES.length,
        onPageChange: (next) => ({ _tag: "ChangedPage", page: next }),
      },
      columns: [
        { key: "name", header: "City", width: proportional(1) },
        { key: "country", header: "Country", width: proportional(1) },
        {
          key: "population",
          header: "Population",
          width: pixel(110),
          align: "end",
        },
      ],
    }),
});
