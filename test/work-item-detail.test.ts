import { describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as HtmlLocator from "effect/ui/html/testing/HtmlLocator";
import * as HtmlPlay from "effect/ui/html/testing/HtmlPlay";
import * as Locator from "effect/ui/testing/Locator";
import * as TestHost from "effect/ui/testing/TestHost";

import { template } from "#site/templates/work-item-detail/index.ts";

import { viewHost } from "./view.ts";

const button = (name: string) => HtmlLocator.role("button", { name });

describe("work-item-detail", () => {
  const Page = viewHost((h) => h.div.children(template.render(h)));

  it.effect("counts the finished subtasks", () =>
    Effect.gen(function* () {
      const play = yield* HtmlPlay.make(Page, {});
      yield* play.expect(Locator.text("2 of 5 complete")).toExist();
      yield* play.click(HtmlLocator.role("checkbox", { name: /^Draft/u }));
      yield* play.expect(Locator.text("3 of 5 complete")).toExist();
    }).pipe(Effect.provide(TestHost.layer())),
  );

  it.effect("deletes an attachment only once it is confirmed", () =>
    Effect.gen(function* () {
      const play = yield* HtmlPlay.make(Page, {});
      const deleted = Locator.text(
        "Demo: Interview transcripts.pdf would be deleted here",
      );
      yield* play.click(button("Actions for Interview transcripts.pdf"));
      yield* play.click(HtmlLocator.role("menuitem", { name: "Delete" }));
      yield* play.expect(HtmlLocator.role("alertdialog", {})).toExist();
      yield* play.expect(deleted).toBeAbsent();
      yield* play.click(button("Delete"));
      yield* play.expect(deleted).toExist();
    }).pipe(Effect.provide(TestHost.layer())),
  );
});
