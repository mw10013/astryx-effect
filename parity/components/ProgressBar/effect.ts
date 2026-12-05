import { ProgressBar } from "#astryx-effect/ProgressBar.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  ProgressBar: (h, node) => {
    const { value, max, isIndeterminate, valueText, ...look } = node.props;
    return ProgressBar(h, {
      ...look,
      props: {
        value: isIndeterminate === true ? null : (value ?? 0),
        max,
        valueText,
      },
    });
  },
};
