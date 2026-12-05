import { Button } from "astryx-effect/Button.ts";
import { HStack } from "astryx-effect/HStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

export const ButtonStates = Html.component({
  name: "ButtonStates",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    HStack(h, { gap: 2, wrap: "wrap" }).children(
      Button(h, { label: "Disabled", props: { disabled: true } }),
      Button(h, {
        label: "Focusable when disabled",
        props: { disabled: true, focusableWhenDisabled: true },
      }),
      Button(h, { label: "Saving", variant: "primary", isLoading: true }),
    ),
});
