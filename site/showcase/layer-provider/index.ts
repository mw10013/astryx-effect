import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "LayerProvider",
  description:
    "Keeps popups and toasts clear of a bar that floats over an edge of the viewport.",
  examples: [
    {
      id: "player",
      title: "A player over the bottom edge",
      description:
        "The provider's inset is the bar's height, given once: the menu opens above the bar and the toast sits on top of it.",
      file: "LayerProviderPlayer",
    },
  ],
};
