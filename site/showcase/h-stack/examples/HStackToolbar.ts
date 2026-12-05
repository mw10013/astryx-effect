import { Button } from "astryx-effect/Button.ts";
import { svg } from "astryx-effect/glyph.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { Text } from "astryx-effect/Text.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import { Inbox as InboxSvg } from "lucide-static";

const Inbox = svg(InboxSvg);

export const HStackToolbar = Html.component({
  name: "HStackToolbar",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    HStack(h, {
      hAlign: "between",
      vAlign: "center",
      gap: 4,
      width: 420,
    }).children(
      HStack(h, { gap: 2, vAlign: "center" }).children(
        Icon(h, { icon: Inbox, color: "secondary" }),
        Text(h, { type: "label" }).children("Inbox"),
      ),
      HStack(h, { gap: 2 }).children(
        Button(h, { label: "Archive", size: "sm" }),
        Button(h, { label: "Reply", size: "sm", variant: "primary" }),
      ),
    ),
});
