import { Card } from "astryx-effect/Card.ts";
import { pixel, proportional, Table } from "astryx-effect/Table.ts";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const EVENTS = [
  "Deployed the billing service",
  "Rolled back the search index",
  "Added a region",
  "Rotated the signing key",
  "Raised the rate limit",
];
const TOTAL = 60;
const BATCH = 15;

const TableLoadMoreMessage = UiSchema.TaggedEnum({
  RequestedMore: {},
  Loaded: {},
});

const LoadBatch = Command.make("LoadBatch", {}, () =>
  Effect.sleep("900 millis").pipe(Effect.as(TableLoadMoreMessage.Loaded())),
);

export const TableLoadMore = Html.component({
  name: "TableLoadMore",
  model: Schema.Struct({ count: Schema.Number, isLoading: Schema.Boolean }),
  message: TableLoadMoreMessage,
}).make({
  init: () => ({ count: BATCH, isLoading: false }),
  update: {
    RequestedMore: ($) =>
      $.model.isLoading
        ? $.model
        : $.evolve({ isLoading: () => true }).run(LoadBatch.make()),
    Loaded: ($) =>
      $.evolve({
        count: (count) => Math.min(TOTAL, count + BATCH),
        isLoading: () => false,
      }),
  },
  view: (h, { count, isLoading }) =>
    Card(h, { width: "100%", height: 320, padding: 0 }).children(
      Table(h, {
        data: Array.from({ length: count }, (_, index) => ({
          id: String(TOTAL - index),
          event: EVENTS[index % EVENTS.length] ?? "",
        })),
        idKey: "id",
        "aria-label": "Activity",
        virtualization: { rows: { rowHeight: 37, initialViewportHeight: 320 } },
        infiniteScroll: {
          hasMore: count < TOTAL,
          isLoading,
          onLoadMore: TableLoadMoreMessage.RequestedMore(),
        },
        columns: [
          { key: "id", header: "Event", width: pixel(80), align: "end" },
          { key: "event", header: "What happened", width: proportional(1) },
        ],
      }),
    ),
});
