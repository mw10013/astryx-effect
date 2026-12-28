import { describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as HtmlLocator from "effect/ui/html/testing/HtmlLocator";
import * as HtmlPlay from "effect/ui/html/testing/HtmlPlay";
import * as Locator from "effect/ui/testing/Locator";
import * as TestHost from "effect/ui/testing/TestHost";

import { template } from "#site/templates/product-detail/index.ts";

import { viewHost } from "./view.ts";

const button = (name: string) => HtmlLocator.role("button", { name });
const checkbox = (name: string) => HtmlLocator.role("checkbox", { name });

describe("ProductDetail", () => {
  const Page = viewHost((h) => h.div.children(template.render(h)));

  it.effect("keeps one image selected", () =>
    Effect.gen(function* () {
      const play = yield* HtmlPlay.make(Page, {});
      const third = checkbox("Product image 3");
      yield* play.click(third);
      yield* play.click(third);
      yield* play.expect(third).toHaveAttribute("aria-checked", "true");
      yield* play
        .expect(checkbox("Product image 1"))
        .toHaveAttribute("aria-checked", "false");
    }).pipe(Effect.provide(TestHost.layer())),
  );

  it.effect("adds the chosen quantity and glaze to the cart", () =>
    Effect.gen(function* () {
      const play = yield* HtmlPlay.make(Page, {});
      yield* play.click(HtmlLocator.role("radio", { name: "Sage" }));
      yield* play.click(button("Increase quantity"));
      yield* play.click(button("Add to Cart"));
      yield* play
        .expect(
          Locator.text(
            "Demo: 2 × Solstice Mug & Plate Set (Sage) would be added to the cart here",
          ),
        )
        .toExist();
    }).pipe(Effect.provide(TestHost.layer())),
  );
});
