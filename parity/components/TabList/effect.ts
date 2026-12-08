import { Icon } from "#astryx-effect/Icon.ts";
import { TabList } from "#astryx-effect/TabList.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  TabList: (h, node) => {
    const { value, ...props } = node.props;
    return TabList(
      h,
      {
        ...props,
        props: { value },
        onEmit: { Selected: () => undefined },
      },
      node.children.map(
        ({ props: { icon, selectedIcon, endContent, ...tab } }) => ({
          ...tab,
          endContent:
            endContent === undefined ? undefined : h.span.children(endContent),
          icon: icon === undefined ? undefined : Icon(h, { icon, size: "sm" }),
          selectedIcon:
            selectedIcon === undefined
              ? undefined
              : Icon(h, { icon: selectedIcon, size: "sm" }),
        }),
      ),
    );
  },
};
