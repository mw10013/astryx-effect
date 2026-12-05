import { HStack } from "astryx-effect/HStack.ts";
import { Spinner } from "astryx-effect/Spinner.ts";
import { Text } from "astryx-effect/Text.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

export const SpinnerShades = Html.component({
  name: "SpinnerShades",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    HStack(h, { gap: 6, vAlign: "center", wrap: "wrap" }).children(
      Spinner(h, { size: "lg", shade: "default" }),
      Spinner(h, { size: "lg", shade: "subtle" }),
      Text(h, { color: "accent" }).children(
        Spinner(h, { size: "sm", shade: "inherit" }).attr(
          "aria-hidden",
          "true",
        ),
        " Saving…",
      ),
    ),
});
