import { ChatMessage } from "#astryx-effect/ChatMessage.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  ChatMessage: (h, { props, children }, render) =>
    ChatMessage(
      h,
      {
        ...props,
        avatar: props.avatar === undefined ? undefined : render(props.avatar),
        metadata:
          props.metadata === undefined ? undefined : render(props.metadata),
      },
      children.map((child) => render(child)),
    ),
};
