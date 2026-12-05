import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as HtmlServer from "effect/ui/html/HtmlServer";
import * as Router from "effect/ui/Router";

import { App } from "#site/App.ts";
import { AppRoute, componentHref, notFoundHref } from "#site/routes.ts";
import { type ShowcaseExample, SHOWCASES } from "#site/showcase.ts";

/** Renders one example alone on the server. Run one page with `vp test run -t "<slug>/"`. */
const renderExample = (example: ShowcaseExample) =>
  HtmlServer.renderToHtml(
    Html.component({
      name: "Host",
      model: Schema.Struct({}),
      message: Schema.Never,
    }).make({
      init: () => ({}),
      update: ($) => $.model,
      view: (h) => h.div.children(example.render(h)),
    }),
    {},
  );

const renderPage = (url: string) =>
  HtmlServer.renderToHtml(App, Router.props(AppRoute)).pipe(
    Effect.provide(Router.static({ routes: AppRoute, url })),
  );

describe("site", () => {
  it("has at least one showcase, each with a unique slug", () => {
    assert.isAbove(SHOWCASES.length, 0);
    const slugs = SHOWCASES.map(({ slug }) => slug);
    assert.strictEqual(new Set(slugs).size, slugs.length);
  });

  it.effect(
    "renders the not-found page that the build writes to 404.html",
    () =>
      Effect.gen(function* () {
        const { failures, html } = yield* renderPage(notFoundHref());
        assert.deepStrictEqual(failures, []);
        assert.include(html, ">Page not found</h1>");
      }),
  );
});

for (const showcase of SHOWCASES) {
  describe(`${showcase.slug}/`, () => {
    it("has examples with unique ids and their code", () => {
      assert.isAbove(showcase.examples.length, 0);
      const ids = showcase.examples.map(({ id }) => id);
      assert.strictEqual(new Set(ids).size, ids.length);
      for (const example of showcase.examples) {
        assert.include(example.code, "Html.component(");
      }
    });

    for (const example of showcase.examples) {
      it.effect(`renders ${example.id}`, () =>
        Effect.gen(function* () {
          const { failures, html } = yield* renderExample(example);
          assert.deepStrictEqual(failures, []);
          assert.isAbove(html.length, 20);
        }),
      );
    }

    it.effect("renders its page with every example", () =>
      Effect.gen(function* () {
        const { failures, html } = yield* renderPage(
          componentHref(showcase.slug),
        );
        assert.deepStrictEqual(failures, []);
        assert.include(html, `>${showcase.name}</h1>`);
        for (const example of showcase.examples) {
          assert.include(html, `id="${example.id}"`);
        }
      }),
    );
  });
}
