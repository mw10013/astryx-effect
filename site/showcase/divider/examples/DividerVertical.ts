import { Divider } from "astryx-effect/Divider.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Text } from "astryx-effect/Text.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

export const DividerVertical = Html.component({
  name: "DividerVertical",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    HStack(h, { gap: 3, height: 24 }).children(
      Text(h, { type: "supporting" }).children("128 images"),
      Divider(h, { orientation: "vertical" }),
      Text(h, { type: "supporting" }).children("12 folders"),
      Divider(h, { orientation: "vertical" }),
      Text(h, { type: "supporting" }).children("3 notes"),
    ),
});
