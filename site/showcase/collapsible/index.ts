import type { Showcase } from "#site/showcase.ts";

import { CollapsibleChevronStart } from "./examples/CollapsibleChevronStart.ts";
import collapsibleChevronStartCode from "./examples/CollapsibleChevronStart.ts?raw";
import { CollapsibleDisabled } from "./examples/CollapsibleDisabled.ts";
import collapsibleDisabledCode from "./examples/CollapsibleDisabled.ts?raw";
import { CollapsibleToggle } from "./examples/CollapsibleToggle.ts";
import collapsibleToggleCode from "./examples/CollapsibleToggle.ts?raw";

export const showcase: Showcase = {
  slug: "collapsible",
  name: "Collapsible",
  description:
    "A trigger row that shows and hides a panel beneath it, with the open state held in your model.",
  examples: [
    {
      id: "toggle",
      title: "Toggle",
      description:
        "The model holds open and stores what the kit's Toggled event reports.",
      code: collapsibleToggleCode,
      render: (h) => CollapsibleToggle(h, {}),
    },
    {
      id: "chevron-start",
      title: "Chevron at the start",
      description:
        "A list of folders, each open on its own, with the chevron before the label.",
      code: collapsibleChevronStartCode,
      render: (h) => CollapsibleChevronStart(h, {}),
    },
    {
      id: "disabled",
      title: "Disabled",
      description:
        "A disabled trigger is natively disabled and leaves the tab order.",
      code: collapsibleDisabledCode,
      render: (h) => CollapsibleDisabled(h, {}),
    },
  ],
};
