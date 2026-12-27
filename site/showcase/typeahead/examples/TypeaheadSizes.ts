import { Typeahead } from "astryx-effect/Typeahead.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";

const FRUITS = [
  { value: "apple", label: "Apple" },
  { value: "banana", label: "Banana" },
  { value: "cherry", label: "Cherry" },
];

export const TypeaheadSizes = <M>(h: Html.H<M>) =>
  VStack(h, { gap: 4, width: 280 }).children(
    ...(["sm", "md", "lg"] as const).map((size) =>
      Typeahead(h, {
        key: size,
        label: `Fruit (${size})`,
        size,
        props: { items: FRUITS, value: "banana" },
      }),
    ),
  );
