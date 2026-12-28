import {
  ChatComposerInput,
  fromSegments,
  textSegment,
  tokenSegment,
} from "#astryx-effect/ChatComposerInput.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  ChatComposerInput: (h, { props }) => {
    const { value = "", token, isDisabled, ...look } = props;
    return ChatComposerInput(h, {
      ...look,
      props: {
        draft: fromSegments([
          textSegment(value),
          ...(token === undefined
            ? []
            : [tokenSegment(token), textSegment(" ")]),
        ]),
        revision: 0,
        isDisabled,
      },
    });
  },
};
