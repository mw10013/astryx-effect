import { InternationalizationProvider } from "astryx-effect/InternationalizationProvider.ts";
import { Timestamp } from "astryx-effect/Timestamp.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as DateTime from "effect/DateTime";
import type * as Html from "effect/ui/html/Html";

const value = "2026-03-21T12:00:00Z";
const now = DateTime.makeUnsafe("2026-03-21T14:00:00Z");

export const TimestampLocales = <M>(h: Html.H<M>) =>
  VStack(h, { gap: 2, hAlign: "start" }).children(
    InternationalizationProvider(h, {
      key: "relative",
      locale: "fr-FR",
      view: (h) =>
        h.span.children(Timestamp(h, { value, now, format: "relative" })),
    }),
    InternationalizationProvider(h, {
      key: "absolute",
      locale: "fa-IR",
      calendar: "persian",
      view: (h) =>
        VStack(h, { gap: 1, hAlign: "start" }).children(
          Timestamp(h, {
            value,
            format: "date_long",
            timezoneID: "UTC",
            tooltipEntries: [{ format: "date_long", timezoneID: "UTC" }],
          }),
          Timestamp(h, { value, format: "system_date", timezoneID: "UTC" }),
        ),
    }),
  );
