/// <reference types="effect/ui/html/HtmlServerViteDocument" />
import * as HtmlServerHttp from "effect/ui/html/HtmlServerHttp";
import { document } from "virtual:effect/ui/document";

import { App } from "./App.ts";
import {
  AppRoute,
  componentHref,
  homeHref,
  notFoundHref,
  templateFullHref,
  templateHref,
} from "./routes.ts";
import { SHOWCASES } from "./showcase.ts";
import { TEMPLATES } from "./templates.ts";

export default HtmlServerHttp.layerHttp(App, {
  routes: AppRoute,
  document,
  base: import.meta.env.BASE_URL,
});

/**
 * Every page is static: the front page, each showcase, each template in the
 * docs and full-window, and the not-found
 * page, which answers 404 and so is written to `404.html`.
 */
export const prerender: readonly string[] = [
  homeHref(),
  ...SHOWCASES.map((showcase) => componentHref(showcase.slug)),
  ...TEMPLATES.flatMap((template) => [
    templateHref(template.slug),
    templateFullHref(template.slug),
  ]),
  notFoundHref(),
];
