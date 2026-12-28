import { ChatComposerDrawer } from "@astryxdesign/core/Chat";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  ChatComposerDrawer: ({ props, children }) =>
    createElement(loose(ChatComposerDrawer), { ...props }, ...children),
};
