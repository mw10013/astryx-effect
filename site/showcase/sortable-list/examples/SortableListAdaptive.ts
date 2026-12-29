import { SortableList } from "astryx-effect/SortableList.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const SortableListAdaptiveMessage = UiSchema.TaggedEnum({
  Reordered: { from: Schema.Number, to: Schema.Number },
});

export const SortableListAdaptive = Html.component({
  name: "SortableListAdaptive",
  model: Schema.Struct({ categories: Schema.Array(Schema.String) }),
  message: SortableListAdaptiveMessage,
}).make({
  init: () => ({ categories: ["Lamps", "Rugs", "Shelves", "Sofas"] }),
  update: ($, { from, to }) => {
    const categories = [...$.model.categories];
    categories.splice(to, 0, ...categories.splice(from, 1));
    return { categories };
  },
  view: (h, model) =>
    VStack(h, { width: 360 }).children(
      SortableList(
        h,
        {
          label: "Shop categories",
          handleRevealBehavior: "adaptive",
          onEmit: ({ from, to }) =>
            SortableListAdaptiveMessage.Reordered({ from, to }),
        },
        model.categories.map((category) => ({
          id: category,
          label: category,
        })),
      ),
    ),
});
