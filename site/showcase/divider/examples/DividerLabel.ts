import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { Divider } from "astryx-effect/Divider.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";

export const DividerLabel = <M>(h: Html.H<M>) =>
  Card(h, { width: 320 }).children(
    VStack(h, { gap: 4, hAlign: "stretch" }).children(
      Button(h, { label: "Continue with email", variant: "primary" }),
      Divider(h, { label: "or" }),
      Button(h, { label: "Continue with a passkey" }),
    ),
  );
