import { SortableList } from "astryx-effect/SortableList.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const SortableListRankedMessage = UiSchema.TaggedEnum({
  Reordered: { from: Schema.Number, to: Schema.Number },
});

export const SortableListRanked = Html.component({
  name: "SortableListRanked",
  model: Schema.Struct({ cities: Schema.Array(Schema.String) }),
  message: SortableListRankedMessage,
}).make({
  init: () => ({ cities: ["Lisbon", "Kyoto", "Oaxaca", "Tromsø"] }),
  update: ($, { from, to }) => {
    const cities = [...$.model.cities];
    cities.splice(to, 0, ...cities.splice(from, 1));
    return { cities };
  },
  view: (h, model) =>
    VStack(h, { width: 360 }).children(
      SortableList(
        h,
        {
          label: "Cities to visit",
          listStyle: "decimal",
          density: "compact",
          handlePlacement: "start",
          onEmit: ({ from, to }) =>
            SortableListRankedMessage.Reordered({ from, to }),
        },
        model.cities.map((city) => ({
          id: city,
          label: city,
          isDisabled: city === "Tromsø",
        })),
      ),
    ),
});
