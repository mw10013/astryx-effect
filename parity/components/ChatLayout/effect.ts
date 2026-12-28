import { ChatLayout } from "#astryx-effect/ChatLayout.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  ChatLayout: (h, { props, children }, render) =>
    ChatLayout(
      h,
      { ...props, composer: render(props.composer), messageIds: [] },
      children.map((child) => render(child)),
    ),
};
