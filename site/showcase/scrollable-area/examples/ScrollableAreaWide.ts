import { ScrollableArea } from "astryx-effect/ScrollableArea.ts";
import { Text } from "astryx-effect/Text.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

export const ScrollableAreaWide = Html.component({
  name: "ScrollableAreaWide",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    // `inline` sizes the content to its widest line and scrolls sideways.
    ScrollableArea(
      h,
      { label: "Build command", axis: "inline", maxWidth: 360, padding: 2 },
      Text(h, { type: "code" }).children(
        "vp run site:build && vp run parity --workers 6 && vp test run --reporter verbose",
      ),
    ),
});
