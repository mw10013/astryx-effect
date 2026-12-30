import { describe, it } from "@effect/vitest";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as HtmlLocator from "effect/ui/html/testing/HtmlLocator";
import * as HtmlPlay from "effect/ui/html/testing/HtmlPlay";
import * as TestHost from "effect/ui/testing/TestHost";
import * as UiSchema from "effect/ui/UiSchema";

import { Calendar } from "./Calendar.ts";

const month = DateTime.makeUnsafe("2025-06-01T00:00:00Z");
const Message = UiSchema.TaggedEnum({ Picked: { days: Schema.String } });
const picked = (...days: readonly DateTime.Utc[]) =>
  Message.Picked({ days: days.map(DateTime.formatIsoDateUtc).join("..") });
const notWednesday = (day: DateTime.Utc) =>
  DateTime.getPartUtc(day, "weekDay") !== 3;

const calendar = (mode: "single" | "range") =>
  Html.component({
    name: "Picker",
    model: Schema.Struct({ days: Schema.String }),
    message: Message,
  }).make({
    init: () => ({ days: "none" }),
    update: ($, { days }) => $.evolve({ days }),
    view: (h, { days }) => {
      const shared = {
        dateConstraints: [notWednesday],
        props: { value: null, month, today: month },
      };
      return h.div(
        h.output.attr("aria-label", "Picked dates").children(days),
        mode === "single"
          ? Calendar(h, {
              ...shared,
              onEmit: {
                Picked: ({ date }) => picked(date),
                RequestedMonth: () => undefined,
              },
            })
          : Calendar(h, {
              ...shared,
              mode,
              onEmit: {
                Picked: ({ start, end }) => picked(start, end),
                RequestedMonth: () => undefined,
              },
            }),
      );
    },
  });

describe("Calendar", () => {
  it.effect.each([
    ["single", "2025-06-12"],
    ["range", "2025-06-10..2025-06-12"],
  ] as const)(
    "picks in %s mode, and no day `dateConstraints` refuses",
    ([mode, days]) =>
      Effect.gen(function* () {
        const play = yield* HtmlPlay.make(calendar(mode), {});
        const press = (name: string) =>
          play.click(HtmlLocator.role("button", { name }));
        const shows = (text: string) =>
          play
            .expect(HtmlLocator.role("status", { name: "Picked dates" }))
            .toHaveText(text);
        yield* press("Wednesday, June 11, 2025");
        yield* shows("none");
        if (mode === "range") yield* press("Tuesday, June 10, 2025");
        yield* press("Thursday, June 12, 2025");
        yield* shows(days);
      }).pipe(Effect.provide(TestHost.layer())),
  );
});
