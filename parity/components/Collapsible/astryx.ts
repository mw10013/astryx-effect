import { Collapsible } from "@astryxdesign/core/Collapsible";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  Collapsible: ({
    props: { trigger, body, isOpen, isDisabled, chevronPosition },
  }) =>
    createElement(
      loose(Collapsible),
      {
        trigger,
        isOpen,
        isDisabled,
        chevronPosition,
        onOpenChange: () => undefined,
      },
      body,
    ),
};
