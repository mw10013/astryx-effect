import { Avatar } from "astryx-effect/Avatar.ts";
import { Card } from "astryx-effect/Card.ts";
import { List } from "astryx-effect/List.ts";
import { StatusDot } from "astryx-effect/StatusDot.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const PEOPLE = [
  { name: "Ada Lovelace", variant: "success", status: "Online" },
  { name: "Grace Hopper", variant: "warning", status: "Away" },
  { name: "Alan Turing", variant: "neutral", status: "Offline" },
] as const;

const StatusDotInListMessage = UiSchema.TaggedEnum({
  OpenedChat: { name: Schema.String },
});

export const StatusDotInList = Html.component({
  name: "StatusDotInList",
  model: Schema.Struct({ open: Schema.String }),
  message: StatusDotInListMessage,
}).make({
  init: () => ({ open: "Ada Lovelace" }),
  update: ($, { name }) => $.evolve({ open: () => name }),
  view: (h, model) =>
    Card(h, { width: 320 }).children(
      List(
        h,
        {},
        PEOPLE.map((person) => ({
          label: person.name,
          startContent: Avatar(h, {
            key: person.name,
            name: person.name,
            size: "sm",
          }),
          endContent: StatusDot(h, {
            variant: person.variant,
            label: person.status,
          }),
          isSelected: person.name === model.open,
          onPress: StatusDotInListMessage.OpenedChat({ name: person.name }),
        })),
      ),
    ),
});
