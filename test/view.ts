import { assert } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as HtmlServer from "effect/ui/html/HtmlServer";
import type * as View from "effect/ui/View";

type Draw = (h: Html.H<never>) => View.Content<never>;

export const viewHost = (view: Draw) =>
  Html.component({
    name: "Host",
    model: Schema.Struct({}),
    message: Schema.Never,
  }).make({ init: () => ({}), update: ($) => $.model, view });

export const renderView = (view: Draw) =>
  HtmlServer.renderToHtml(viewHost(view), {}).pipe(
    Effect.map(({ failures, html }) => {
      assert.deepStrictEqual(failures, []);
      return html;
    }),
  );
