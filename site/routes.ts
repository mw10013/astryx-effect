import * as Schema from "effect/Schema";
import * as Route from "effect/ui/Route";

import { SHOWCASES } from "./showcase.ts";
import { TEMPLATES } from "./templates.ts";

const TemplateSlug = Schema.Literals(
  TEMPLATES.map((template) => template.slug),
);

/**
 * The site's pages. A slug no showcase or template has fails to decode, so
 * its URL falls through to `NotFound`, a 404.
 */
export const AppRoute = Route.union({
  Home: Route.make("/"),
  Component: Route.make("/components/:slug", {
    params: {
      slug: Schema.Literals(SHOWCASES.map((showcase) => showcase.slug)),
    },
  }),
  Template: Route.make("/templates/:slug", { params: { slug: TemplateSlug } }),
  /** The template alone, full-window, with no docs shell. */
  TemplateFull: Route.make("/templates/:slug/full", {
    params: { slug: TemplateSlug },
  }),
  NotFound: Route.make("/*"),
});

export type AppRoute = typeof AppRoute.Type;

export const homeHref = () => AppRoute.Home.href();

export const componentHref = (slug: string) =>
  AppRoute.Component.href({ params: { slug } });

export const templateHref = (slug: string) =>
  AppRoute.Template.href({ params: { slug } });

export const templateFullHref = (slug: string) =>
  AppRoute.TemplateFull.href({ params: { slug } });

/** A path no page has, so it renders `NotFound`. */
export const notFoundHref = () =>
  AppRoute.NotFound.href({ params: { "*": "404" } });
