import { Layout, LayoutContent } from "astryx-effect/Layout.ts";
import { Text } from "astryx-effect/Text.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

export const Blank = Html.component({
  name: "Blank",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    Layout(h, {
      content: LayoutContent(h, { role: "main" }).children(
        Text(h, { as: "h1", type: "large" }).children("New Page"),
      ),
    }),
});
