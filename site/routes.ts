import * as Schema from "effect/Schema";
import * as Route from "effect/ui/Route";

import { SHOWCASES } from "./showcase.ts";

/**
 * The site's pages. A slug no showcase has fails to decode, so its URL falls
 * through to `NotFound`, a 404.
 */
export const AppRoute = Route.union({
  Home: Route.make("/"),
  Component: Route.make("/components/:slug", {
    params: {
      slug: Schema.Literals(SHOWCASES.map((showcase) => showcase.slug)),
    },
  }),
  NotFound: Route.make("/*"),
});

export type AppRoute = typeof AppRoute.Type;

export const homeHref = () => AppRoute.Home.href();

export const componentHref = (slug: string) =>
  AppRoute.Component.href({ params: { slug } });

/** A path no page has, so it renders `NotFound`. */
export const notFoundHref = () =>
  AppRoute.NotFound.href({ params: { "*": "404" } });
