import { Card } from "astryx-effect/Card.ts";
import { Grid } from "astryx-effect/Grid.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { SortableGroup } from "astryx-effect/SortableGroup.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as KitSortableGroup from "effect/ui/kit/SortableGroup";
import * as UiSchema from "effect/ui/UiSchema";

const Column = Schema.Struct({
  id: Schema.String,
  tasks: Schema.Array(Schema.String),
});

const SortableGroupBoardMessage = UiSchema.TaggedEnum({
  Moved: {
    from: KitSortableGroup.SortableGroupPlace,
    to: KitSortableGroup.SortableGroupPlace,
  },
});

export const SortableGroupBoard = Html.component({
  name: "SortableGroupBoard",
  model: Schema.Struct({ columns: Schema.Array(Column) }),
  message: SortableGroupBoardMessage,
}).make({
  init: () => ({
    columns: [
      { id: "To do", tasks: ["Write the brief", "Book the venue", "Print"] },
      { id: "Doing", tasks: ["Sketch the layout"] },
      { id: "Done", tasks: [] },
    ],
  }),
  update: ($, { from, to }) => {
    const task = $.model.columns.find(({ id }) => id === from.list)?.tasks[
      from.index
    ];
    if (task === undefined) return $.model;
    return {
      columns: $.model.columns.map(({ id, tasks }) => {
        const left = tasks.filter((other) => other !== task);
        return {
          id,
          tasks: id === to.list ? left.toSpliced(to.index, 0, task) : left,
        };
      }),
    };
  },
  view: (h, model) =>
    SortableGroup(
      h,
      {
        lists: model.columns.map(({ id, tasks }) => ({
          id,
          name: id,
          rows: tasks.map((task) => ({ id: task, label: task })),
        })),
        onEmit: ({ from, to }) => SortableGroupBoardMessage.Moved({ from, to }),
      },
      (list) =>
        Grid(h, { columns: 3, gap: 3, width: "100%" }).children(
          model.columns.map(({ id }) =>
            Card(h, { padding: 3 }).children(
              VStack(h, { gap: 2, height: "100%" }).children(
                Heading(h, { level: 4 }).children(id),
                list(id),
              ),
            ),
          ),
        ),
    ),
});
