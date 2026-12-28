import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { HStack } from "astryx-effect/HStack.ts";
import {
  Layout,
  LayoutContent,
  LayoutFooter,
  LayoutHeader,
} from "astryx-effect/Layout.ts";
import { Text } from "astryx-effect/Text.ts";
import type * as Html from "effect/ui/html/Html";

export const LayoutRegions = <M>(h: Html.H<M>) =>
  Card(h, { padding: 0, width: 420 }).children(
    Layout(h, {
      height: "auto",
      header: LayoutHeader(
        h,
        { hasDivider: true, padding: 4 },
        Text(h, { type: "display-3", as: "h3" }).children("Invite teammates"),
      ),
      children: LayoutContent(h, { padding: 4 }).children(
        Text(h, { color: "secondary" }).children(
          "Teammates get access to every project in this workspace once they accept.",
        ),
      ),
      footer: LayoutFooter(
        h,
        { hasDivider: true, padding: 4 },
        HStack(h, { gap: 2, hAlign: "end" }).children(
          Button(h, { label: "Cancel", variant: "ghost" }),
          Button(h, { label: "Send invites", variant: "primary" }),
        ),
      ),
    }),
  );
