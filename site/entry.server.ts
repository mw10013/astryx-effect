/// <reference types="effect/ui/html/HtmlServerViteDocument" />
import * as HtmlServerHttp from "effect/ui/html/HtmlServerHttp";
import { document } from "virtual:effect/ui/document";

import { App } from "./App.ts";
import { AppRoute, componentHref, homeHref, notFoundHref } from "./routes.ts";
import { SHOWCASES } from "./showcase.ts";

export default HtmlServerHttp.layerHttp(App, {
  routes: AppRoute,
  document,
  base: import.meta.env.BASE_URL,
});

/**
 * Every page is static: the front page, each showcase, and the not-found
 * page, which answers 404 and so is written to `404.html`.
 */
export const prerender: readonly string[] = [
  homeHref(),
  ...SHOWCASES.map((showcase) => componentHref(showcase.slug)),
  notFoundHref(),
];
