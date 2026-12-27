import { HStack } from "astryx-effect/HStack.ts";
import { Text } from "astryx-effect/Text.ts";
import { Timestamp } from "astryx-effect/Timestamp.ts";
import type * as Html from "effect/ui/html/Html";

export const TimestampLink = <M>(h: Html.H<M>) =>
  HStack(h, { gap: 2, vAlign: "center" }).children(
    Text(h, { type: "label" }).children("Ada Lovelace"),
    Timestamp(h, {
      value: "2026-02-19T17:00:00Z",
      format: "date_time",
      timezoneID: "UTC",
      isTimezoneShown: true,
      href: "#comment-42",
    }),
  );
