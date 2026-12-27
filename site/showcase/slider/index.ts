import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Slider",
  description:
    "A labelled slider for a number or a range, whose value lives in your model.",
  examples: [
    {
      id: "volume",
      title: "Controlled",
      description:
        "Drag the thumb or use the arrow keys; past 90 the field shows its error.",
      file: "SliderVolume",
    },
    {
      id: "range",
      title: "Range",
      description:
        "Two thumbs kept two steps apart, the value shown as text. The description follows Committed, once a drag or a key press ends.",
      file: "SliderPriceRange",
    },
    {
      id: "marks",
      title: "Marks",
      description: "Labelled ticks, with the value formatted for the tooltip.",
      file: "SliderMarks",
    },
    {
      id: "states",
      title: "Vertical and disabled",
      file: "SliderStates",
    },
  ],
};
