import { Badge } from "astryx-effect/Badge.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

export const BadgeVariants = Html.component({
  name: "BadgeVariants",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    VStack(h, { gap: 3 }).children(
      HStack(h, { gap: 2, wrap: "wrap" }).children(
        Badge(h, { label: "Draft" }),
        Badge(h, { variant: "info", label: "In review" }),
        Badge(h, { variant: "success", label: "Paid" }),
        Badge(h, { variant: "warning", label: "Unfulfilled" }),
        Badge(h, { variant: "error", label: "Failed" }),
      ),
      HStack(h, { gap: 2, wrap: "wrap" }).children(
        Badge(h, { variant: "blue", label: "Engineering" }),
        Badge(h, { variant: "cyan", label: "Data" }),
        Badge(h, { variant: "green", label: "Growth" }),
        Badge(h, { variant: "orange", label: "Sales" }),
        Badge(h, { variant: "pink", label: "Brand" }),
        Badge(h, { variant: "purple", label: "Design" }),
        Badge(h, { variant: "red", label: "Security" }),
        Badge(h, { variant: "teal", label: "Support" }),
        Badge(h, { variant: "yellow", label: "Legal" }),
      ),
    ),
});
