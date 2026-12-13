import { Timestamp } from "astryx-effect/Timestamp.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

export const TimestampLive = Html.component({
  name: "TimestampLive",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    VStack(h, { gap: 2 }).children(
      Timestamp(h, {
        key: "launch",
        value: "2026-02-19T17:00:00Z",
        format: "relative",
      }),
      Timestamp(h, {
        key: "deploy",
        value: "2026-12-01T09:00:00Z",
        format: "relative",
        isLive: true,
      }),
    ),
});
