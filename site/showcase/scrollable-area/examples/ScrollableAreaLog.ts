import { ScrollableArea } from "astryx-effect/ScrollableArea.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

const EVENTS = Array.from(
  { length: 24 },
  (_, index) => `Deploy ${String(24 - index)} finished on staging`,
);

export const ScrollableAreaLog = Html.component({
  name: "ScrollableAreaLog",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    // The area joins the tab order once its content overflows, so the arrow
    // keys scroll it.
    ScrollableArea(
      h,
      { label: "Deploy history", height: 200, padding: 2 },
      VStack(h, { gap: 1 }).children(
        EVENTS.map((event) => Text(h, {}).children(event)),
      ),
    ),
});
