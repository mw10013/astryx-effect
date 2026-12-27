import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Switch",
  description:
    "A labelled on/off control for a setting that takes effect at once, its value in your model.",
  examples: [
    {
      id: "settings",
      title: "Controlled",
      description:
        "Each click stores the new value; the digest stays disabled until notifications are on.",
      file: "SwitchSettings",
    },
    {
      id: "layout",
      title: "Size and label placement",
      description:
        "A small switch, a label before the switch, and a label spread to the row's far end.",
      file: "SwitchLayout",
    },
    {
      id: "states",
      title: "Required, loading and disabled",
      description:
        "The required switch shows its error while off and a success message once on. `isLoading` is only a look, so the app ignores the toggle while it saves.",
      file: "SwitchStates",
    },
  ],
};
