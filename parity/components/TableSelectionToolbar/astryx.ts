import { Button } from "@astryxdesign/core/Button";
import { TableSelectionToolbar } from "@astryxdesign/core/Table";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  TableSelectionToolbar: ({
    props: { selectedKeys, actions, selectionLabel, ...look },
  }) =>
    createElement(loose(TableSelectionToolbar), {
      ...look,
      selection: {
        selectedKeys: new Set(selectedKeys),
        selectedCount: selectedKeys.length,
        hasSelection: selectedKeys.length > 0,
        clearSelection: () => undefined,
      },
      renderSelectionLabel:
        selectionLabel === undefined ? undefined : () => selectionLabel,
      startContent: actions?.map((label) =>
        createElement(loose(Button), { key: label, label, variant: "ghost" }),
      ),
    }),
};
