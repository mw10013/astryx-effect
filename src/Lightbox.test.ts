import { describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as HtmlLocator from "effect/ui/html/testing/HtmlLocator";
import * as HtmlPlay from "effect/ui/html/testing/HtmlPlay";
import * as TestHost from "effect/ui/testing/TestHost";
import * as UiSchema from "effect/ui/UiSchema";

import { Lightbox } from "./Lightbox.ts";

const Message = UiSchema.TaggedEnum({ Moved: { index: Schema.Number } });

const Photos = Html.component({
  name: "Photos",
  model: Schema.Struct({ index: Schema.Number }),
  message: Message,
}).make({
  init: () => ({ index: 0 }),
  update: ($, { index }) => $.evolve({ index }),
  view: (h, { index }) =>
    Lightbox(h, {
      media: ["A lake", "A hill", "A dune"].map((alt) => ({ src: "/a", alt })),
      index,
      onIndexChange: (moved) => Message.Moved({ index: moved }),
      props: { open: true },
    }),
});

describe("Lightbox", () => {
  it.effect(
    "moves by arrow key and button, and keeps focus on Next at the last photo",
    () =>
      Effect.gen(function* () {
        const play = yield* HtmlPlay.make(Photos, {});
        const at = (name: string) =>
          play.expect(HtmlLocator.role("dialog", { name })).toExist();
        const next = HtmlLocator.role("button", { name: "Next" });
        yield* at("A lake");
        yield* play.click(next);
        yield* at("A hill");
        yield* play.press("ArrowLeft");
        yield* at("A lake");
        yield* play.press("ArrowRight");
        yield* at("A hill");
        yield* play.click(next);
        yield* at("A dune");
        yield* play.expect(next).toHaveAttribute("aria-disabled", "true");
        yield* play.expect(next).toBeFocused();
      }).pipe(Effect.provide(TestHost.layer())),
  );
});
