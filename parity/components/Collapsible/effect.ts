import { Collapsible } from "#astryx-effect/Collapsible.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  Collapsible: (h, node) => {
    const { trigger, body, isOpen, isDisabled, chevronPosition } = node.props;
    return Collapsible(h, {
      props: { open: isOpen, disabled: isDisabled },
      trigger,
      chevronPosition,
      children: body,
    });
  },
};
