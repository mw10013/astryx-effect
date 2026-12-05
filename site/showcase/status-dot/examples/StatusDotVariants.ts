import { HStack } from "astryx-effect/HStack.ts";
import { StatusDot } from "astryx-effect/StatusDot.ts";
import { Text } from "astryx-effect/Text.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

const VARIANTS = [
  { variant: "success", label: "Online" },
  { variant: "warning", label: "Degraded" },
  { variant: "error", label: "Offline" },
  { variant: "accent", label: "New" },
  { variant: "neutral", label: "Idle" },
] as const;

export const StatusDotVariants = Html.component({
  name: "StatusDotVariants",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    HStack(h, { gap: 5, wrap: "wrap", hAlign: "center" }).children(
      ...VARIANTS.map(({ variant, label }) =>
        HStack(h, { gap: 2, vAlign: "center" }).children(
          StatusDot(h, { variant, label }),
          Text(h).attr("aria-hidden", "true").children(label),
        ),
      ),
    ),
});
