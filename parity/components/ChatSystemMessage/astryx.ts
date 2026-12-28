import { ChatSystemMessage } from "@astryxdesign/core/Chat";
import { Icon } from "@astryxdesign/core/Icon";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  ChatSystemMessage: ({ props: { icon, ...props }, children }) =>
    createElement(
      loose(ChatSystemMessage),
      {
        ...props,
        icon:
          icon === undefined
            ? undefined
            : createElement(Icon, { icon, size: "sm" }),
      },
      ...children,
    ),
};
