import type { Showcase } from "#site/showcase.ts";

import { AspectRatioEllipse } from "./examples/AspectRatioEllipse.ts";
import aspectRatioEllipseCode from "./examples/AspectRatioEllipse.ts?raw";
import { AspectRatioFit } from "./examples/AspectRatioFit.ts";
import aspectRatioFitCode from "./examples/AspectRatioFit.ts?raw";
import { AspectRatioRatios } from "./examples/AspectRatioRatios.ts";
import aspectRatioRatiosCode from "./examples/AspectRatioRatios.ts?raw";

export const showcase: Showcase = {
  slug: "aspect-ratio",
  name: "AspectRatio",
  description:
    "A box of a fixed width-to-height ratio, as wide as its container, for pictures and video.",
  examples: [
    {
      id: "ratios",
      title: "Ratios",
      description:
        "ratio is width over height; the box takes its container's width.",
      code: aspectRatioRatiosCode,
      render: (h) => AspectRatioRatios(h, {}),
    },
    {
      id: "fit",
      title: "Fit",
      description:
        "cover crops the picture to fill the box, contain letterboxes it, and center keeps its own size.",
      code: aspectRatioFitCode,
      render: (h) => AspectRatioFit(h, {}),
    },
    {
      id: "ellipse",
      title: "Ellipse",
      description:
        "shape ellipse clips the box: a circle at 1:1, an oval otherwise.",
      code: aspectRatioEllipseCode,
      render: (h) => AspectRatioEllipse(h, {}),
    },
  ],
};
