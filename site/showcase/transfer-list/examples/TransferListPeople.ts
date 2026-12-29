import { Avatar } from "astryx-effect/Avatar.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Text } from "astryx-effect/Text.ts";
import { TransferList } from "astryx-effect/TransferList.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const PEOPLE = [
  { value: "ada", label: "Ada Lovelace", description: "Engineering" },
  { value: "grace", label: "Grace Hopper", description: "Engineering" },
  { value: "katherine", label: "Katherine Johnson", description: "Research" },
  { value: "hedy", label: "Hedy Lamarr", description: "Design" },
];

const TransferListPeopleMessage = UiSchema.TaggedEnum({
  ChosePeople: { value: Schema.Array(Schema.String) },
});

export const TransferListPeople = Html.component({
  name: "TransferListPeople",
  model: Schema.Struct({ people: Schema.Array(Schema.String) }),
  message: TransferListPeopleMessage,
}).make({
  init: () => ({ people: [] }),
  update: (_$, { value }) => ({ people: value }),
  view: (h, model) =>
    VStack(h, { width: "100%" }).children(
      TransferList(h, {
        label: "Reviewers",
        options: PEOPLE,
        selectedLabel: "Reviewing",
        availableLabel: "Team",
        selectedEmptyText: "Nobody reviews this yet",
        availableEmptyText: "The whole team is reviewing",
        renderOption: ({ label, description }) =>
          HStack(h, { gap: 2, align: "center" }).children(
            Avatar(h, { key: label, name: label, size: "sm" }),
            Text(h).children(label),
            Text(h, { type: "supporting" }).children(description),
          ),
        props: { value: model.people },
        onEmit: ({ value }) => TransferListPeopleMessage.ChosePeople({ value }),
      }),
    ),
});
