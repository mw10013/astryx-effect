import type { Showcase } from "#site/showcase.ts";

import { ToolbarActions } from "./examples/ToolbarActions.ts";
import toolbarActionsCode from "./examples/ToolbarActions.ts?raw";
import { ToolbarThreeLanes } from "./examples/ToolbarThreeLanes.ts";
import toolbarThreeLanesCode from "./examples/ToolbarThreeLanes.ts?raw";
import { ToolbarVertical } from "./examples/ToolbarVertical.ts";
import toolbarVerticalCode from "./examples/ToolbarVertical.ts?raw";

export const showcase: Showcase = {
  slug: "toolbar",
  name: "Toolbar",
  description:
    "A row of controls that takes one stop in the tab order and moves focus between them with the arrow keys.",
  examples: [
    {
      id: "actions",
      title: "Actions",
      description:
        "Start and end slots of buttons drawn from the kit's parts; each click updates the model.",
      code: toolbarActionsCode,
      render: (h) => ToolbarActions(h, {}),
    },
    {
      id: "three-lanes",
      title: "Three lanes",
      description:
        "A center slot keeps the title centered between the start and end controls, on a section with a bottom divider.",
      code: toolbarThreeLanesCode,
      render: (h) => ToolbarThreeLanes(h, {}),
    },
    {
      id: "vertical",
      title: "Vertical",
      description:
        "A vertical toolbar moves with Up and Down; the disabled item keeps its place in the order.",
      code: toolbarVerticalCode,
      render: (h) => ToolbarVertical(h, {}),
    },
  ],
};
