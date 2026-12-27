import { HStack } from "astryx-effect/HStack.ts";
import { Text } from "astryx-effect/Text.ts";
import { Timestamp } from "astryx-effect/Timestamp.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as DateTime from "effect/DateTime";
import type * as Html from "effect/ui/html/Html";

const NOW = DateTime.makeUnsafe("2026-02-19T17:00:00Z");

const ROWS = [
  ["Edited", { minutes: 4 }],
  ["Commented", { hours: 2 }],
  ["Opened", { days: 1 }],
  ["Created", { days: 12 }],
] as const;

export const TimestampRelative = <M>(h: Html.H<M>) =>
  VStack(h, { gap: 2 }).children(
    ...ROWS.map(([label, ago]) =>
      HStack(h, { gap: 3 }).children(
        Text(h, { type: "label" }).children(label),
        Timestamp(h, {
          key: `${label}-long`,
          value: DateTime.subtract(NOW, ago),
          now: NOW,
          timezoneID: "UTC",
        }),
        Timestamp(h, {
          key: `${label}-short`,
          value: DateTime.subtract(NOW, ago),
          format: "relative_short",
          now: NOW,
        }),
      ),
    ),
  );
