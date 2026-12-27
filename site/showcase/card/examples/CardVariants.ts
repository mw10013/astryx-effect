import { Card, type CardVariant } from "astryx-effect/Card.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Text } from "astryx-effect/Text.ts";
import type * as Html from "effect/ui/html/Html";

const VARIANTS: readonly CardVariant[] = [
  "default",
  "muted",
  "transparent",
  "blue",
  "green",
  "orange",
  "purple",
  "red",
];

export const CardVariants = <M>(h: Html.H<M>) =>
  HStack(h, { gap: 3, wrap: "wrap", hAlign: "center" }).children(
    ...VARIANTS.map((variant) =>
      Card(h, { variant, width: 120, padding: 3 }).children(
        Text(h, { type: "label" }).children(variant),
      ),
    ),
  );
