import { ChatTokenizedText } from "@astryxdesign/core/Chat";
import { Icon } from "@astryxdesign/core/Icon";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  ChatTokenizedText: ({ props: { tokens }, children }) =>
    createElement(loose(ChatTokenizedText), {
      children: children[0],
      tokens: tokens?.map(({ icon, ...token }) => ({
        ...token,
        icon:
          icon === undefined
            ? undefined
            : createElement(loose(Icon), { icon, size: "xsm" }),
      })),
    }),
};
