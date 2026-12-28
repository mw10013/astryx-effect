import { ChatSendButton } from "@astryxdesign/core/Chat";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  ChatSendButton: ({ props }) =>
    createElement(loose(ChatSendButton), { ...props }),
};
