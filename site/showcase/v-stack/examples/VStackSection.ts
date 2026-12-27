import { Button } from "astryx-effect/Button.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";

export const VStackSection = <M>(h: Html.H<M>) =>
  VStack(h, { gap: 4, hAlign: "start", maxWidth: 320 }).children(
    VStack(h, { gap: 1 }).children(
      Text(h, { type: "large", as: "h3" }).children("Back up your stash"),
      Text(h, { type: "supporting" }).children(
        "Copies every folder to the cloud each night, and keeps thirty days of history.",
      ),
    ),
    Button(h, { label: "Turn on backups", variant: "primary" }),
  );
