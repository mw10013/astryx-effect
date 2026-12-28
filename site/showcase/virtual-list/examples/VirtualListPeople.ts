import { Avatar } from "astryx-effect/Avatar.ts";
import { Card } from "astryx-effect/Card.ts";
import { Text } from "astryx-effect/Text.ts";
import { VirtualList } from "astryx-effect/VirtualList.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const FIRST = ["Ada", "Grace", "Alan", "Edsger", "Barbara", "Donald", "Radia"];
const LAST = ["Lovelace", "Hopper", "Turing", "Dijkstra", "Liskov"];
const TEAMS = ["Design", "Engineering", "Support"];

const personAt = (index: number) => ({
  name: `${FIRST[index % FIRST.length] ?? ""} ${LAST[index % LAST.length] ?? ""}`,
  team: TEAMS[index % TEAMS.length] ?? "",
});

const VirtualListPeopleMessage = UiSchema.TaggedEnum({
  Selected: { index: Schema.Number },
});

export const VirtualListPeople = Html.component({
  name: "VirtualListPeople",
  model: Schema.Struct({ selected: Schema.Number }),
  message: VirtualListPeopleMessage,
}).make({
  init: () => ({ selected: 1 }),
  update: ($, { index }) => $.evolve({ selected: index }),
  view: (h, model) =>
    VStack(h, { gap: 3, width: 360 }).children(
      Card(h, {}).children(
        VirtualList(
          h,
          {
            label: "People",
            height: 320,
            props: { count: 5000, itemSize: 56, initialCount: 8 },
          },
          (index) => {
            const { name, team } = personAt(index);
            return {
              label: name,
              description: team,
              startContent: Avatar(h, { key: String(index), name, size: "sm" }),
              endContent: Text(h, { type: "supporting" }).children(
                `#${String(index + 1)}`,
              ),
              isSelected: index === model.selected,
              onPress: VirtualListPeopleMessage.Selected({ index }),
            };
          },
        ),
      ),
      Text(h, { color: "secondary" }).children(
        `Showing ${personAt(model.selected).name}, #${String(model.selected + 1)}`,
      ),
    ),
});
