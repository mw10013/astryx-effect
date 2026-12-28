import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "NumberInput",
  description:
    "A labelled number field whose value lives in your model, with steppers, units and a locale's format.",
  examples: [
    {
      id: "seats",
      title: "Controlled",
      description:
        "Type, use the arrow keys or the wheel, or hold a stepper; the value stays between 1 and 50, and clearing it shows the error.",
      file: "NumberInputSeats",
    },
    {
      id: "price",
      title: "Format and clear button",
      description:
        "A currency format: the field shows it once it loses focus, and the description follows Committed. The clear button commits no value.",
      file: "NumberInputPrice",
    },
    {
      id: "sizes",
      title: "Sizes and units",
      description: "Small, medium and large; Shift with an arrow steps by 64.",
      file: "NumberInputSizes",
    },
    {
      id: "zoom",
      title: "Start icon",
      description:
        "A glyph before the value; the wheel over the focused field steps by 10.",
      file: "NumberInputZoom",
    },
    {
      id: "states",
      title: "Placeholder, status, read-only and disabled",
      description:
        "Whole numbers only: a typed fraction rounds once the field loses focus. Under 18 shows a warning.",
      file: "NumberInputStates",
    },
  ],
};
