import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

const NOTE =
  "The whole folder moves to the Trash, with every image and note in it. You can restore it from the Trash for thirty days.";

export const TextTruncation = Html.component({
  name: "TextTruncation",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    VStack(h, { gap: 4, width: 260 }).children(
      Text(h, { maxLines: 1 }).attr("title", NOTE).children(NOTE),
      Text(h, { maxLines: 2 }).attr("title", NOTE).children(NOTE),
      Text(h, { justify: "center", display: "block" }).children(NOTE),
    ),
});
