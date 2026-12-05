import type { Showcase } from "#site/showcase.ts";

import { SliderMarks } from "./examples/SliderMarks.ts";
import sliderMarksCode from "./examples/SliderMarks.ts?raw";
import { SliderPriceRange } from "./examples/SliderPriceRange.ts";
import sliderPriceRangeCode from "./examples/SliderPriceRange.ts?raw";
import { SliderStates } from "./examples/SliderStates.ts";
import sliderStatesCode from "./examples/SliderStates.ts?raw";
import { SliderVolume } from "./examples/SliderVolume.ts";
import sliderVolumeCode from "./examples/SliderVolume.ts?raw";

export const showcase: Showcase = {
  slug: "slider",
  name: "Slider",
  description:
    "A labelled slider for a number or a range, whose value lives in your model.",
  examples: [
    {
      id: "volume",
      title: "Controlled",
      description:
        "Drag the thumb or use the arrow keys; past 90 the field shows its error.",
      code: sliderVolumeCode,
      render: (h) => SliderVolume(h, {}),
    },
    {
      id: "range",
      title: "Range",
      description:
        "Two thumbs kept two steps apart, the value shown as text. The description follows Committed, once a drag or a key press ends.",
      code: sliderPriceRangeCode,
      render: (h) => SliderPriceRange(h, {}),
    },
    {
      id: "marks",
      title: "Marks",
      description: "Labelled ticks, with the value formatted for the tooltip.",
      code: sliderMarksCode,
      render: (h) => SliderMarks(h, {}),
    },
    {
      id: "states",
      title: "Vertical and disabled",
      code: sliderStatesCode,
      render: (h) => SliderStates(h, {}),
    },
  ],
};
