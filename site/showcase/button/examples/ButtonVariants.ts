import { Button } from "astryx-effect/Button.ts";
import { HStack } from "astryx-effect/HStack.ts";
import type * as Html from "effect/ui/html/Html";

export const ButtonVariants = <M>(h: Html.H<M>) =>
  HStack(h, { gap: 2, wrap: "wrap" }).children(
    Button(h, { label: "Primary", variant: "primary" }),
    Button(h, { label: "Secondary", variant: "secondary" }),
    Button(h, { label: "Ghost", variant: "ghost" }),
    Button(h, { label: "Destructive", variant: "destructive" }),
  );
