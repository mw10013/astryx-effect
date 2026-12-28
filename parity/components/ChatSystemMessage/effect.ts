import { ChatSystemMessage } from "#astryx-effect/ChatSystemMessage.ts";
import { Icon } from "#astryx-effect/Icon.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  ChatSystemMessage: (h, { props: { icon, ...props }, children }) =>
    ChatSystemMessage(
      h,
      {
        ...props,
        icon: icon === undefined ? undefined : Icon(h, { icon, size: "sm" }),
      },
      children[0],
    ),
};
