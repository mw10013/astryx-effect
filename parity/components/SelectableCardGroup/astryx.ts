import { SelectableCard } from "@astryxdesign/core/SelectableCard";
import { SelectableCardGroup } from "@astryxdesign/core/SelectableCardGroup";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

import { plans } from "./cases.ts";

export const renderers: Renderers = {
  SelectableCardGroup: ({ props }) =>
    createElement(
      loose(SelectableCardGroup),
      {
        ...props,
        label: "Plan",
        description: "Choose a workspace plan.",
        value: props.type === "multiple" ? ["team"] : "team",
        onChange: () => undefined,
      },
      ...plans.map((item) =>
        createElement(
          loose(SelectableCard),
          { ...item, key: item.value },
          item.label,
        ),
      ),
    ),
};
