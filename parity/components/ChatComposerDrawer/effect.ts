import { ChatComposerDrawer } from "#astryx-effect/ChatComposerDrawer.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  ChatComposerDrawer: (h, { props, children }) =>
    ChatComposerDrawer(h, { key: "drawer", ...props }, [...children]),
};
