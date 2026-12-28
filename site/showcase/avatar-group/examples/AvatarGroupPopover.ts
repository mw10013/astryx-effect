import { Avatar } from "astryx-effect/Avatar.ts";
import { AvatarGroup, AvatarGroupOverflow } from "astryx-effect/AvatarGroup.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Popover } from "astryx-effect/Popover.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const WATCHERS = [
  "Priya Shah",
  "Marcus Chen",
  "Sofia Alvarez",
  "Jordan Blake",
  "Lin Wei",
  "Aisha Okafor",
];
const VISIBLE = 3;

const AvatarGroupPopoverMessage = UiSchema.TaggedEnum({
  RequestedOpen: {},
  RequestedClose: {},
});

export const AvatarGroupPopover = Html.component({
  name: "AvatarGroupPopover",
  model: Schema.Struct({ open: Schema.Boolean }),
  message: AvatarGroupPopoverMessage,
}).make({
  init: () => ({ open: false }),
  update: {
    RequestedOpen: ($) => $.evolve({ open: true }),
    RequestedClose: ($) => $.evolve({ open: false }),
  },
  view: (h, model) =>
    AvatarGroup(h, {}, (avatarGroup) => [
      ...WATCHERS.slice(0, VISIBLE).map((name) =>
        Avatar(h, { key: name, name, avatarGroup }),
      ),
      Popover(h, {
        label: "All watchers",
        content: VStack(h, { gap: 2 }).children(
          WATCHERS.map((name) =>
            HStack(h, { gap: 2, vAlign: "center" }).children(
              Avatar(h, { key: name, name, size: "xsm" }),
              Text(h).children(name),
            ),
          ),
        ),
        props: { open: model.open },
        onEmit: {
          RequestedOpen: () => AvatarGroupPopoverMessage.RequestedOpen(),
          RequestedClose: () => AvatarGroupPopoverMessage.RequestedClose(),
          Settled: () => undefined,
        },
        view: (popover) =>
          AvatarGroupOverflow(h, {
            avatarGroup,
            count: WATCHERS.length - VISIBLE,
            element: popover.trigger({ element: h.button }),
          }),
      }),
    ]).attr("aria-label", "Watchers"),
});
