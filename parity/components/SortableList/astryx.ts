import { List, ListItem } from "@astryxdesign/core/List";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";
import { createReorderable } from "#parity/shared/reorderable.ts";

const noop = () => undefined;

export const renderers: Renderers = {
  SortableList: ({
    props: { rows, handlePlacement, handleRevealBehavior, ...props },
  }) =>
    createElement(
      loose(List),
      {
        ...props,
        reorderable: createReorderable({
          onReorder: noop,
          handle: {
            placement: handlePlacement ?? "end",
            revealBehavior: handleRevealBehavior ?? "always",
          },
        }),
      },
      ...rows.map((row) =>
        createElement(loose(ListItem), {
          key: row.label,
          itemKey: row.label,
          ...row,
        }),
      ),
    ),
};
