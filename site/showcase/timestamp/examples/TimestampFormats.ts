import { HStack } from "astryx-effect/HStack.ts";
import { Text } from "astryx-effect/Text.ts";
import { Timestamp, type TimestampFormat } from "astryx-effect/Timestamp.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

const FORMATS: readonly TimestampFormat[] = [
  "date",
  "date_long",
  "date_weekday",
  "date_time",
  "time",
  "system_date",
  "system_date_time",
  "system_time",
  "unix_seconds",
];

export const TimestampFormats = Html.component({
  name: "TimestampFormats",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    VStack(h, { gap: 2 }).children(
      ...FORMATS.map((format) =>
        HStack(h, { gap: 3 }).children(
          Text(h, { type: "code" }).children(format),
          Timestamp(h, {
            value: "2026-02-19T17:00:00Z",
            format,
            timezoneID: "UTC",
          }),
        ),
      ),
    ),
});
