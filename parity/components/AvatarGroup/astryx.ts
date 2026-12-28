import { Avatar } from "@astryxdesign/core/Avatar";
import {
  AvatarGroup,
  AvatarGroupOverflow,
} from "@astryxdesign/core/AvatarGroup";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

import { PEOPLE } from "./cases.ts";

export const renderers: Renderers = {
  AvatarGroup: ({ props: { members = PEOPLE, overflow, ...props } }) =>
    createElement(
      loose(AvatarGroup),
      props,
      ...members.map((member, index) =>
        createElement(loose(Avatar), { ...member, key: index }),
      ),
      overflow !== undefined &&
        createElement(
          loose(AvatarGroupOverflow),
          {
            count: overflow.count,
            onClick: overflow.isButton === true ? () => undefined : undefined,
          },
          overflow.content,
        ),
    ),
};
