import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Button",
  description:
    "A button with Astryx's look that sends a message when it is pressed.",
  examples: [
    {
      id: "press",
      title: "Press",
      description: "A primary button whose press updates the model.",
      file: "ButtonPress",
    },
    {
      id: "variants",
      title: "Variants",
      description: "Primary, secondary, ghost and destructive.",
      file: "ButtonVariants",
    },
    {
      id: "sizes",
      title: "Sizes",
      description: "Small, medium and large, and a square icon-only button.",
      file: "ButtonSizes",
    },
    {
      id: "states",
      title: "Disabled and loading",
      description:
        "Press Save to hear “Loading”. The button keeps focus and its name while saving for three seconds.",
      file: "ButtonStates",
    },
  ],
};
