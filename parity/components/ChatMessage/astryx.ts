import { ChatMessage } from "@astryxdesign/core/Chat";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  ChatMessage: ({ props: { avatar, metadata, ...props }, children }, render) =>
    createElement(
      loose(ChatMessage),
      {
        ...props,
        avatar: avatar === undefined ? undefined : render(avatar),
        metadata: metadata === undefined ? undefined : render(metadata),
      },
      ...children.map(render),
    ),
};
