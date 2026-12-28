import { ChatMessageBubble } from "#astryx-effect/ChatMessageBubble.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  ChatMessageBubble: (h, { props, children }, render) =>
    ChatMessageBubble(
      h,
      {
        ...props,
        metadata:
          props.metadata === undefined ? undefined : render(props.metadata),
      },
      children.map((child) => render(child)),
    ),
};
