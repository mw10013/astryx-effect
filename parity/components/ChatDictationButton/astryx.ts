import { ChatDictationButton } from "@astryxdesign/core/Chat";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  ChatDictationButton: ({
    props: { size, isListening = false, volume = 0, bands = [] },
  }) =>
    createElement(loose(ChatDictationButton), {
      size,
      isHiddenWhenUnsupported: false,
      dictation: { isSupported: true, isListening, volume, bands },
    }),
};
