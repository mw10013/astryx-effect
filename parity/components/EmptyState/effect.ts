import { EmptyState } from "#astryx-effect/EmptyState.ts";
import { Icon } from "#astryx-effect/Icon.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  EmptyState: (h, node, render) => {
    const { icon, ...props } = node.props;
    return EmptyState(h, {
      ...props,
      icon: icon === undefined ? undefined : Icon(h, { icon, size: "lg" }),
      actions: node.children.map(render),
    });
  },
};
