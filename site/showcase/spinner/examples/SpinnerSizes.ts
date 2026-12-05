import { HStack } from "astryx-effect/HStack.ts";
import { Spinner } from "astryx-effect/Spinner.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

export const SpinnerSizes = Html.component({
  name: "SpinnerSizes",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    HStack(h, { gap: 4, vAlign: "center" }).children(
      Spinner(h, { size: "sm" }),
      Spinner(h, { size: "md" }),
      Spinner(h, { size: "lg" }),
      Spinner(h, { size: "xl" }),
    ),
});
