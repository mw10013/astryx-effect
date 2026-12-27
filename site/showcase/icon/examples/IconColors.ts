import { svg } from "astryx-effect/glyph.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon, type IconColor } from "astryx-effect/Icon.ts";
import type * as Html from "effect/ui/html/Html";
import { Heart as HeartSvg } from "lucide-static";

const Heart = svg(HeartSvg);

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

export const IconColors = <M>(h: Html.H<M>) =>
  HStack(h, { gap: 3, vAlign: "center", wrap: "wrap" }).children(
    ...COLORS.map((color) => Icon(h, { icon: Heart, color, size: "lg" })),
  );
