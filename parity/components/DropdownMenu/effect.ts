import type { Renderers } from "#parity/effect.ts";
import { HeldMenu } from "#parity/shared/effect.ts";

export const renderers: Renderers = {
  DropdownMenu: (h, node) =>
    HeldMenu(h, {
      props: { kind: "DropdownMenu", json: JSON.stringify(node.props) },
    }),
};
