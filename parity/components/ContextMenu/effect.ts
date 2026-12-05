import type { Renderers } from "#parity/effect.ts";
import { HeldMenu } from "#parity/shared/effect.ts";

export const renderers: Renderers = {
  ContextMenu: (h, node) =>
    HeldMenu(h, {
      props: { kind: "ContextMenu", json: JSON.stringify(node.props) },
    }),
};
