import { List, ListItem } from "@astryxdesign/core/List";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

// oxlint-disable-next-line no-restricted-imports -- Astryx exports it only from its root, which loads every component and times out test/parity-cases.test.ts on a busy machine
import { createReorderable } from "../../../node_modules/@astryxdesign/core/dist/reorderable/createReorderable.js";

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
