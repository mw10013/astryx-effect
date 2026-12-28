import { Avatar } from "astryx-effect/Avatar.ts";
import {
  AvatarGroupOverflow,
  AvatarGroupToolbar,
} from "astryx-effect/AvatarGroup.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
const Message = UiSchema.TaggedEnum({ Selected: { name: Schema.String } });
export const AvatarGroupActions = Html.component({
  name: "AvatarGroupActions",
  model: Schema.Struct({ selection: Schema.String }),
  message: Message,
}).make({
  init: () => ({ selection: "All reviewers" }),
  update: ($, { name }) => $.evolve({ selection: () => name }),
  view: (h, { selection }) =>
    VStack(h, { gap: 3, hAlign: "center" }).children(
      AvatarGroupToolbar(
        h,
        {
          label: "Reviewers",
          size: "lg",
          props: {
            items: [{ value: "nina" }, { value: "will" }, { value: "more" }],
          },
        },
        (member) => [
          Avatar(h, {
            key: "nina",
            avatarGroup: member("nina"),
            name: "Nina Shah",
            status: { dot: { label: "Online" } },
            onPress: Message.Selected({ name: "Nina Shah" }),
          }),
          Avatar(h, {
            key: "will",
            avatarGroup: member("will"),
            name: "Will Park",
            href: "/components/avatar",
            tooltip: "View avatar examples",
          }),
          AvatarGroupOverflow(h, {
            avatarGroup: member("more"),
            count: 3,
            onPress: Message.Selected({ name: "All reviewers" }),
          }),
        ],
      ),
      Text(h).children(selection),
    ),
});
