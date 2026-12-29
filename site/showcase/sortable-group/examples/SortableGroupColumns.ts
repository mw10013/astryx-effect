import { Card } from "astryx-effect/Card.ts";
import { SortableGroup } from "astryx-effect/SortableGroup.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as KitSortableGroup from "effect/ui/kit/SortableGroup";
import * as UiSchema from "effect/ui/UiSchema";

const LISTS = [
  { id: "shown", name: "Shown columns" },
  { id: "hidden", name: "Hidden columns" },
] as const;

const SortableGroupColumnsMessage = UiSchema.TaggedEnum({
  Moved: {
    from: KitSortableGroup.SortableGroupPlace,
    to: KitSortableGroup.SortableGroupPlace,
  },
});

export const SortableGroupColumns = Html.component({
  name: "SortableGroupColumns",
  model: Schema.Struct({
    shown: Schema.Array(Schema.String),
    hidden: Schema.Array(Schema.String),
  }),
  message: SortableGroupColumnsMessage,
}).make({
  init: () => ({
    shown: ["Name", "Status", "Owner"],
    hidden: ["Created", "Size"],
  }),
  update: ($, { from, to }) => {
    const lists = { shown: [...$.model.shown], hidden: [...$.model.hidden] };
    const listOf = (id: string) =>
      id === "shown" ? lists.shown : lists.hidden;
    listOf(to.list).splice(
      to.index,
      0,
      ...listOf(from.list).splice(from.index, 1),
    );
    return lists;
  },
  view: (h, model) =>
    VStack(h, { width: 320 }).children(
      SortableGroup(
        h,
        {
          density: "compact",
          handleRevealBehavior: "adaptive",
          lists: LISTS.map(({ id, name }) => ({
            id,
            name,
            rows: model[id].map((column) => ({ id: column, label: column })),
          })),
          onEmit: ({ from, to }) =>
            SortableGroupColumnsMessage.Moved({ from, to }),
        },
        (list) =>
          Card(h).children(
            VStack(h, { gap: 4 }).children(
              LISTS.map(({ id, name }) =>
                VStack(h, { gap: 1 }).children(
                  Text(h, { type: "supporting" }).children(name),
                  list(id),
                ),
              ),
            ),
          ),
      ),
    ),
});
