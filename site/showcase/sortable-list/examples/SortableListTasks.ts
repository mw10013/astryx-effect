import { Badge } from "astryx-effect/Badge.ts";
import { SortableList } from "astryx-effect/SortableList.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const Task = Schema.Struct({
  id: Schema.String,
  title: Schema.String,
  due: Schema.String,
});

const SortableListTasksMessage = UiSchema.TaggedEnum({
  Reordered: { from: Schema.Number, to: Schema.Number },
});

export const SortableListTasks = Html.component({
  name: "SortableListTasks",
  model: Schema.Struct({ tasks: Schema.Array(Task) }),
  message: SortableListTasksMessage,
}).make({
  init: () => ({
    tasks: [
      { id: "brief", title: "Write the brief", due: "Monday" },
      { id: "sketch", title: "Sketch the layout", due: "Tuesday" },
      { id: "build", title: "Build the page", due: "Thursday" },
      { id: "ship", title: "Ship it", due: "Friday" },
    ],
  }),
  update: ($, { from, to }) => {
    const tasks = [...$.model.tasks];
    tasks.splice(to, 0, ...tasks.splice(from, 1));
    return { tasks };
  },
  view: (h, model) =>
    VStack(h, { width: 360 }).children(
      SortableList(
        h,
        {
          header: "This week",
          onEmit: ({ from, to }) =>
            SortableListTasksMessage.Reordered({ from, to }),
        },
        model.tasks.map(({ id, title, due }) => ({
          id,
          label: title,
          description: `Due ${due}`,
          endContent: id === "ship" && Badge(h, { label: "Release" }),
        })),
      ),
    ),
});
