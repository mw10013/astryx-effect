import { ChatLayout } from "@astryxdesign/core/Chat";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  ChatLayout: ({ props, children }, render) =>
    createElement(
      loose(ChatLayout),
      { ...props, composer: render(props.composer) },
      ...children.map(render),
    ),
};
