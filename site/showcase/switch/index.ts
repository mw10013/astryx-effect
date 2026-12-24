import type { Showcase } from "#site/showcase.ts";

import { SwitchLayout } from "./examples/SwitchLayout.ts";
import switchLayoutCode from "./examples/SwitchLayout.ts?raw";
import { SwitchSettings } from "./examples/SwitchSettings.ts";
import switchSettingsCode from "./examples/SwitchSettings.ts?raw";
import { SwitchStates } from "./examples/SwitchStates.ts";
import switchStatesCode from "./examples/SwitchStates.ts?raw";

export const showcase: Showcase = {
  slug: "switch",
  name: "Switch",
  description:
    "A labelled on/off control for a setting that takes effect at once, its value in your model.",
  examples: [
    {
      id: "settings",
      title: "Controlled",
      description:
        "Each click stores the new value; the digest stays disabled until notifications are on.",
      code: switchSettingsCode,
      render: (h) => SwitchSettings(h, {}),
    },
    {
      id: "layout",
      title: "Size and label placement",
      description:
        "A small switch, a label before the switch, and a label spread to the row's far end.",
      code: switchLayoutCode,
      render: (h) => SwitchLayout(h, {}),
    },
    {
      id: "states",
      title: "Required, loading and disabled",
      description:
        "The required switch shows its error while off and a success message once on. `isLoading` is only a look, so the app ignores the toggle while it saves.",
      code: switchStatesCode,
      render: (h) => SwitchStates(h, {}),
    },
  ],
};
