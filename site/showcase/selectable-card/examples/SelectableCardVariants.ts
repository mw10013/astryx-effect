import type { CardVariant } from "astryx-effect/Card.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { SelectableCard } from "astryx-effect/SelectableCard.ts";
import { Text } from "astryx-effect/Text.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

const VARIANTS: readonly CardVariant[] = [
  "default",
  "muted",
  "blue",
  "green",
  "purple",
];

export const SelectableCardVariants = Html.component({
  name: "SelectableCardVariants",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    HStack(h, { gap: 3, wrap: "wrap", hAlign: "center" }).children(
      ...VARIANTS.map((variant) =>
        SelectableCard(
          h,
          {
            key: variant,
            label: variant,
            variant,
            width: 120,
            props: { checked: true },
          },
          Text(h, { type: "label" }).children(variant),
        ),
      ),
      SelectableCard(
        h,
        {
          key: "disabled",
          label: "disabled",
          width: 120,
          props: { checked: false, disabled: true },
        },
        Text(h, { type: "label" }).children("disabled"),
      ),
    ),
});
