import type { Showcase } from "#site/showcase.ts";

import { NumberInputPrice } from "./examples/NumberInputPrice.ts";
import numberInputPriceCode from "./examples/NumberInputPrice.ts?raw";
import { NumberInputSeats } from "./examples/NumberInputSeats.ts";
import numberInputSeatsCode from "./examples/NumberInputSeats.ts?raw";
import { NumberInputSizes } from "./examples/NumberInputSizes.ts";
import numberInputSizesCode from "./examples/NumberInputSizes.ts?raw";
import { NumberInputStates } from "./examples/NumberInputStates.ts";
import numberInputStatesCode from "./examples/NumberInputStates.ts?raw";

export const showcase: Showcase = {
  slug: "number-input",
  name: "NumberInput",
  description:
    "A labelled number field whose value lives in your model, with steppers, units and a locale's format.",
  examples: [
    {
      id: "seats",
      title: "Controlled",
      description:
        "Type, use the arrow keys or the wheel, or hold a stepper; the value stays between 1 and 50, and clearing it shows the error.",
      code: numberInputSeatsCode,
      render: (h) => NumberInputSeats(h, {}),
    },
    {
      id: "price",
      title: "Format",
      description:
        "A currency format: the field shows it once it loses focus, and the description follows Committed.",
      code: numberInputPriceCode,
      render: (h) => NumberInputPrice(h, {}),
    },
    {
      id: "sizes",
      title: "Sizes and units",
      description: "Small, medium and large; Shift with an arrow steps by 64.",
      code: numberInputSizesCode,
      render: (h) => NumberInputSizes(h, {}),
    },
    {
      id: "states",
      title: "Placeholder, status, read-only and disabled",
      description:
        "Whole numbers only: a typed fraction rounds once the field loses focus. Under 18 shows a warning.",
      code: numberInputStatesCode,
      render: (h) => NumberInputStates(h, {}),
    },
  ],
};
