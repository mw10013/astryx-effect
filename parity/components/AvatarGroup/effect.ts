import { Avatar } from "#astryx-effect/Avatar.ts";
import {
  AvatarGroup,
  AvatarGroupOverflow,
} from "#astryx-effect/AvatarGroup.ts";
import type { Renderers } from "#parity/effect.ts";

import { PEOPLE } from "./cases.ts";

export const renderers: Renderers = {
  AvatarGroup: (h, node) => {
    const { members = PEOPLE, overflow, ...look } = node.props;
    return AvatarGroup(h, look, (avatarGroup) => [
      ...members.map((member, index) =>
        Avatar(h, { ...member, key: String(index), avatarGroup }),
      ),
      overflow !== undefined &&
        AvatarGroupOverflow(h, {
          avatarGroup,
          count: overflow.count,
          children: overflow.content,
          element: overflow.isButton === true ? h.button : undefined,
        }),
    ]);
  },
};
