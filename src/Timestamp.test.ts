import type { CalendarSystem } from "@astryxdesign/core/i18n";
import { assert, describe, it } from "@effect/vitest";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as TestClock from "effect/testing/TestClock";
import * as Html from "effect/ui/html/Html";
import * as HtmlServer from "effect/ui/html/HtmlServer";
import * as TestHost from "effect/ui/testing/TestHost";

import { renderView } from "#test/view.ts";

import { InternationalizationProvider } from "./InternationalizationProvider.ts";
import { Timestamp, type TimestampProps } from "./Timestamp.ts";

const VALUE = "2026-02-19T17:00:00Z";
const AT = DateTime.makeUnsafe(VALUE);

const Root = Html.component({
  name: "TimestampRoot",
  props: Schema.Struct({ isLive: Schema.Boolean }),
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    h.div(
      Timestamp(h, {
        value: VALUE,
        format: "relative",
        isLive: h.props.isLive,
      }),
    ),
});

const serverText = (props: TimestampProps) => {
  const Page = Html.component({
    name: "TimestampPage",
    model: Schema.Struct({}),
    message: Schema.Never,
  }).make({
    init: () => ({}),
    update: ($) => $.model,
    view: (h) => h.div(Timestamp(h, props)),
  });
  return Effect.map(HtmlServer.renderToHtml(Page, {}), ({ html }) =>
    html.replaceAll(/<[^>]*>/gu, ""),
  );
};

describe("Timestamp", () => {
  it.effect(
    "keeps the clock placeholder Gregorian and follows the language's text direction",
    () =>
      Effect.gen(function* () {
        const html = yield* renderView((h) =>
          InternationalizationProvider(h, {
            locale: "fa-IR",
            direction: "ltr",
            calendar: "persian",
            view: (h) =>
              h.span(Timestamp(h, { value: VALUE, format: "relative" })),
          }),
        );
        assert.include(html, 'lang="fa-IR" dir="ltr"');
        assert.match(html, /<time[^>]*dir="rtl"[^>]*>[^<]*۲۰۲۶/u);
        assert.notInclude(html, "۱۴۰۴");
      }),
  );

  it.effect.each(["unknown", "bad_calendar"])(
    "uses Gregorian formatting when a configured calendar is %s",
    (calendar) =>
      Effect.gen(function* () {
        const html = yield* renderView((h) =>
          InternationalizationProvider(h, {
            locale: "fa-IR",
            calendar: calendar as CalendarSystem,
            view: (h) =>
              h.span(
                Timestamp(h, {
                  value: VALUE,
                  format: "date_long",
                  timezoneID: "UTC",
                }),
              ),
          }),
        );
        assert.match(html, /<time[^>]*>[^<]*۲۰۲۶/u);
      }),
  );

  it.effect(
    "draws the date and time in UTC on the server until the clock is read",
    () =>
      Effect.gen(function* () {
        assert.strictEqual(
          yield* serverText({ value: VALUE, format: "relative" }),
          "Feb 19, 2026, 5:00 PM UTC",
        );
      }),
  );

  it.effect("counts a relative format from `now`", () =>
    Effect.gen(function* () {
      assert.strictEqual(
        yield* serverText({
          value: VALUE,
          format: "relative",
          now: DateTime.add(AT, { hours: 2 }),
        }),
        "2 hours ago",
      );
    }),
  );

  it.effect.each([
    [{ days: 1 }, "yesterday"],
    [{ days: 27 }, "27 days ago"],
    [{ months: 1 }, "1 month ago"],
    [{ days: 360 }, "11 months ago"],
    [{ years: 1 }, "1 year ago"],
    [{ months: -1 }, "in 1 month"],
  ] as const)(
    "counts calendar months and years: %o reads %s",
    ([after, text]) =>
      Effect.gen(function* () {
        assert.strictEqual(
          yield* serverText({
            value: VALUE,
            format: "relative",
            now: DateTime.add(AT, after),
          }),
          text,
        );
      }),
  );

  it.effect("reads the clock once mounted, and again while live", () =>
    Effect.gen(function* () {
      yield* TestClock.setTime(DateTime.toEpochMillis(AT) + 5000);
      const still = yield* TestHost.mount(Root, { isLive: false });
      const live = yield* TestHost.mount(Root, { isLive: true });
      yield* TestHost.settle;
      assert.strictEqual(still.text(), "now");
      assert.strictEqual(live.text(), "now");
      yield* TestClock.adjust("2 minutes");
      yield* TestHost.settle;
      assert.strictEqual(still.text(), "now");
      assert.strictEqual(live.text(), "2 minutes ago");
    }).pipe(Effect.provide(TestHost.layer())),
  );
});
