import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "AspectRatio",
  description:
    "A box of a fixed width-to-height ratio, as wide as its container, for pictures and video.",
  examples: [
    {
      id: "ratios",
      title: "Ratios",
      description:
        "ratio is width over height; the box takes its container's width.",
      file: "AspectRatioRatios",
    },
    {
      id: "fit",
      title: "Fit",
      description:
        "cover crops the picture to fill the box, contain letterboxes it, and center keeps its own size.",
      file: "AspectRatioFit",
    },
    {
      id: "ellipse",
      title: "Ellipse",
      description:
        "shape ellipse clips the box: a circle at 1:1, an oval otherwise.",
      file: "AspectRatioEllipse",
    },
  ],
};
