import { Button } from "astryx-effect/Button.ts";
import { HStack } from "astryx-effect/HStack.ts";
import type * as Html from "effect/ui/html/Html";

export const ButtonStates = <M>(h: Html.H<M>) =>
  HStack(h, { gap: 2, wrap: "wrap" }).children(
    Button(h, { label: "Disabled", props: { disabled: true } }),
    Button(h, {
      label: "Focusable when disabled",
      props: { disabled: true, focusableWhenDisabled: true },
    }),
    Button(h, { label: "Saving", variant: "primary", isLoading: true }),
  );
