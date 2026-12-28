import { Avatar } from "astryx-effect/Avatar.ts";
import { Button } from "astryx-effect/Button.ts";
import { Item } from "astryx-effect/Item.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const PEOPLE = [
  { name: "Ada Lovelace", role: "Design systems engineer" },
  { name: "Grace Hopper", role: "Compiler platform" },
];

const ItemPeopleMessage = UiSchema.TaggedEnum({
  OpenedProfile: { name: Schema.String },
  PressedMessage: { name: Schema.String },
});

export const ItemPeople = Html.component({
  name: "ItemPeople",
  model: Schema.Struct({ status: Schema.String }),
  message: ItemPeopleMessage,
}).make({
  init: () => ({ status: "Nothing pressed yet" }),
  update: {
    OpenedProfile: ($, { name }) =>
      $.evolve({ status: `Opened ${name}'s profile` }),
    PressedMessage: ($, { name }) => $.evolve({ status: `Messaging ${name}` }),
  },
  view: (h, model) =>
    VStack(h, { gap: 3, width: 400, maxWidth: "100%" }).children(
      VStack(h, {}).children(
        PEOPLE.map(({ name, role }) =>
          Item(h, {
            label: name,
            description: role,
            startContent: Avatar(h, { key: name, name, size: "sm" }),
            endContent: Button(h, {
              label: "Message",
              size: "sm",
              onPress: ItemPeopleMessage.PressedMessage({ name }),
            }).attr("aria-label", `Message ${name}`),
            onPress: ItemPeopleMessage.OpenedProfile({ name }),
          }),
        ),
      ),
      Text(h, { type: "supporting" }).children(model.status),
    ),
});
