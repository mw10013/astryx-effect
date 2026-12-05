import { Heading } from "astryx-effect/Heading.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

export const HeadingLevels = Html.component({
  name: "HeadingLevels",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    VStack(h, { gap: 2 }).children(
      Heading(h, { level: 1 }).children("Heading 1"),
      Heading(h, { level: 2 }).children("Heading 2"),
      Heading(h, { level: 3 }).children("Heading 3"),
      Heading(h, { level: 4 }).children("Heading 4"),
      Heading(h, { level: 5 }).children("Heading 5"),
      Heading(h, { level: 6 }).children("Heading 6"),
    ),
});
