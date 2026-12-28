import { describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as HtmlLocator from "effect/ui/html/testing/HtmlLocator";
import * as HtmlPlay from "effect/ui/html/testing/HtmlPlay";
import * as TestHost from "effect/ui/testing/TestHost";

import { CollapsibleGroupCards } from "#site/showcase/collapsible-group/examples/CollapsibleGroupCards.ts";

const trigger = (name: string) => HtmlLocator.role("button", { name });

describe("CollapsibleGroup", () => {
  it.effect("keeps one item open at a time, each headed by its trigger", () =>
    Effect.gen(function* () {
      const play = yield* HtmlPlay.make(CollapsibleGroupCards, {});
      const heading = HtmlLocator.role("heading", { name: "Alerts", level: 3 });
      yield* play.expect(heading).toExist();
      yield* play
        .expect(trigger("General"))
        .toHaveAttribute("aria-expanded", "true");
      yield* play.click(trigger("Alerts"));
      yield* play
        .expect(trigger("Alerts"))
        .toHaveAttribute("aria-expanded", "true");
      yield* play
        .expect(trigger("General"))
        .toHaveAttribute("aria-expanded", "false");
    }).pipe(Effect.provide(TestHost.layer())),
  );
});
