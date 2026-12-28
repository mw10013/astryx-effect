import {
  CollapsibleGroup,
  CollapsibleGroupItem,
} from "#astryx-effect/CollapsibleGroup.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  CollapsibleGroup: (h, node) => {
    const { items, value, ...look } = node.props;
    return CollapsibleGroup(
      h,
      { ...look, props: { value, multiple: true } },
      (group) =>
        items.map((item) =>
          CollapsibleGroupItem(h, {
            key: item.value,
            group,
            props: { value: item.value, disabled: item.isDisabled },
            trigger: item.trigger,
            children: item.body,
          }),
        ),
    );
  },
};
