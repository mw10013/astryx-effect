import { svg } from "astryx-effect/glyph.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import { Mail as MailSvg, Wifi as WifiSvg } from "lucide-static";

const Mail = svg(MailSvg);
const Wifi = svg(WifiSvg);

export const IconLabel = Html.component({
  name: "IconLabel",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    VStack(h, { gap: 3 }).children(
      HStack(h, { gap: 2, vAlign: "center" }).children(
        Icon(h, { icon: Mail, size: "sm", color: "secondary" }),
        Text(h).children("hello@example.com"),
      ),
      HStack(h, { gap: 2, vAlign: "center" }).children(
        Text(h).children("Network"),
        Icon(h, { icon: Wifi, size: "sm", color: "success", label: "Online" }),
      ),
    ),
});
