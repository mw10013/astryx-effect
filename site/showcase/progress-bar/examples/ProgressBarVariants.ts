import { ProgressBar } from "astryx-effect/ProgressBar.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

export const ProgressBarVariants = Html.component({
  name: "ProgressBarVariants",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    VStack(h, { gap: 4, width: "100%", maxWidth: 360 }).children(
      ProgressBar(h, {
        key: "accent",
        label: "Accent",
        props: { value: 60 },
      }),
      ProgressBar(h, {
        key: "success",
        label: "Success",
        variant: "success",
        props: { value: 100 },
      }),
      ProgressBar(h, {
        key: "warning",
        label: "Warning",
        variant: "warning",
        props: { value: 85 },
      }),
      ProgressBar(h, {
        key: "error",
        label: "Error",
        variant: "error",
        props: { value: 40 },
      }),
      ProgressBar(h, {
        key: "disabled",
        label: "Canceled",
        hasValueLabel: true,
        isDisabled: true,
        props: { value: 30 },
      }),
    ),
});
