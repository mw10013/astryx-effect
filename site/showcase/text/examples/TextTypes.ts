import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

export const TextTypes = Html.component({
  name: "TextTypes",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    VStack(h, { gap: 2, maxWidth: 420 }).children(
      Text(h, { type: "display-1", as: "h1" }).children("Display 1"),
      Text(h, { type: "display-2", as: "h2" }).children("Display 2"),
      Text(h, { type: "display-3", as: "h3" }).children("Display 3"),
      Text(h, { type: "large" }).children("Large text for a lead paragraph."),
      Text(h, { type: "body" }).children("Body text, the default."),
      Text(h, { type: "label" }).children("Label text"),
      Text(h, { type: "supporting" }).children(
        "Supporting text, secondary by default.",
      ),
      Text(h, { type: "code" }).children("const code = true;"),
    ),
});
