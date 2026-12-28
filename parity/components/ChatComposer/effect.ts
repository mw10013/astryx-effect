import { ChatComposer, fromText } from "#astryx-effect/ChatComposer.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  ChatComposer: (h, { props: { value = "", isDisabled, ...look } }) =>
    ChatComposer(h, {
      ...look,
      props: { draft: fromText(value), revision: 0, isDisabled },
    }),
};
