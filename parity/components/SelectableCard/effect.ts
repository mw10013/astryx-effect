import { RadioIndicator } from "#astryx-effect/RadioList.ts";
import {
  SelectableCard,
  type SelectableCardIndicatorProps,
} from "#astryx-effect/SelectableCard.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  SelectableCard: (h, { props, children }, render) => {
    const { isSelected, isDisabled, isRequired, indicator, ...look } = props;
    const indicators = {
      radio: (state: SelectableCardIndicatorProps) => RadioIndicator(h, state),
      none: () => null,
    };
    return SelectableCard(
      h,
      {
        ...look,
        renderIndicator: indicator && indicators[indicator],
        props: {
          checked: isSelected,
          disabled: isDisabled,
          required: isRequired,
        },
      },
      children.map(render),
    );
  },
};
