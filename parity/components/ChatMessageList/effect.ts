import { ChatMessageList } from "#astryx-effect/ChatMessageList.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  ChatMessageList: (h, { props, children }, render) =>
    ChatMessageList(
      h,
      props,
      children.map((child) => render(child)),
    ),
};
