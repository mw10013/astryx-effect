import { HStack } from "astryx-effect/HStack.ts";
import { Text } from "astryx-effect/Text.ts";
import { Timestamp } from "astryx-effect/Timestamp.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

export const TimestampHoverCard = Html.component({
  name: "TimestampHoverCard",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    VStack(h, { gap: 2 }).children(
      HStack(h, { gap: 3 }).children(
        Text(h, { type: "label" }).children("Deployed"),
        Timestamp(h, {
          key: "deployed",
          value: "2026-02-19T17:00:00Z",
          format: "date_time",
          timezoneID: "UTC",
          isTimezoneShown: true,
          tooltipEntries: [
            { timezoneID: "UTC", label: "UTC", isCopyable: true },
            { timezoneID: "America/New_York", label: "New York" },
            { timezoneID: "Asia/Tokyo", label: "Tokyo" },
            { format: "unix_seconds", label: "Unix", isCopyable: true },
          ],
        }),
      ),
      HStack(h, { gap: 3 }).children(
        Text(h, { type: "label" }).children("Edited"),
        Timestamp(h, {
          key: "edited",
          value: "2026-02-19T17:00:00Z",
          format: "date",
          timezoneID: "UTC",
          href: "#edit-7",
          tooltipEntries: [{ timezoneID: "UTC", isCopyable: true }],
        }),
      ),
    ),
});
