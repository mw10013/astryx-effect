import { Icon } from "#astryx-effect/Icon.ts";
import { MetadataList } from "#astryx-effect/MetadataList.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  MetadataList: (h, node, render) =>
    MetadataList(
      h,
      node.props,
      node.children.map(({ props: { icon, ...item }, children }) => ({
        ...item,
        icon: icon === undefined ? undefined : Icon(h, { icon, size: "sm" }),
        children: render(children[0]),
      })),
    ),
};
