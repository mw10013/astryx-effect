import { HStack } from "astryx-effect/HStack.ts";
import { Icon, type IconColor } from "astryx-effect/Icon.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import { Heart } from "lucide";

const COLORS: readonly IconColor[] = [
  "primary",
  "secondary",
  "disabled",
  "accent",
  "success",
  "warning",
  "error",
  "purple",
];

export const IconColors = Html.component({
  name: "IconColors",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    HStack(h, { gap: 3, vAlign: "center", wrap: "wrap" }).children(
      ...COLORS.map((color) => Icon(h, { icon: Heart, color, size: "lg" })),
    ),
});
