import { ChatToolCalls } from "@astryxdesign/core/Chat";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  ChatToolCalls: ({ props }) =>
    createElement(loose(ChatToolCalls), { ...props }),
};
