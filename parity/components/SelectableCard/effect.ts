import { SelectableCard } from "#astryx-effect/SelectableCard.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  SelectableCard: (h, { props, children }, render) => {
    const { isSelected, isDisabled, ...look } = props;
    return SelectableCard(
      h,
      { ...look, props: { checked: isSelected, disabled: isDisabled } },
      children.map(render),
    );
  },
};
