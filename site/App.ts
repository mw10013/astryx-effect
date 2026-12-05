import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { AppShell } from "astryx-effect/AppShell.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { SideNav } from "astryx-effect/SideNav.ts";
import { SideNavItem } from "astryx-effect/SideNavItem.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as Router from "effect/ui/Router";
import * as UiSchema from "effect/ui/UiSchema";

import { ComponentPage } from "./pages/ComponentPage.ts";
import { Home } from "./pages/Home.ts";
import { AppRoute, componentHref, homeHref } from "./routes.ts";
import { findShowcase, SHOWCASES } from "./showcase.ts";

const AppMessage = UiSchema.TaggedEnum({ ChangedRoute: { route: AppRoute } });

const styles = stylex.create({
  // Not sticky: the list is taller than the viewport, and a sticky column
  // would hide its last links until the page's end.
  sideNav: { flexShrink: 0, alignSelf: "flex-start" },
  page: { flexGrow: 1, minWidth: 0 },
  siteName: {
    color: colorVars["--color-text-primary"],
    textDecoration: "none",
  },
});

const ComponentsNav = <M>(h: Html.H<M>, route: AppRoute) =>
  SideNav(h, {
    xstyle: styles.sideNav,
    children: SHOWCASES.map((showcase) =>
      SideNavItem(h, {
        label: showcase.name,
        href: componentHref(showcase.slug),
        isSelected:
          route._tag === "Component" && route.params.slug === showcase.slug,
      }),
    ),
  }).attr("aria-label", "Components");

const NotFound = <M>(h: Html.H<M>) =>
  VStack(h, { gap: 2 }).children(
    Text(h, { type: "display-2", as: "h1" }).children("Page not found"),
    Text(h, { color: "secondary", as: "p" }).children(
      "No page lives at this address.",
    ),
  );

const page = <M>(h: Html.H<M>, route: AppRoute) => {
  switch (route._tag) {
    case "Home": {
      return Home(h);
    }
    case "Component": {
      const showcase = findShowcase(route.params.slug);
      return showcase === undefined ? NotFound(h) : ComponentPage(h, showcase);
    }
    case "NotFound": {
      return NotFound(h);
    }
  }
};

/** The site: the shell, the side nav and the routed page. */
export const App = Html.component({
  name: "App",
  props: Schema.Struct({ route: AppRoute }),
  model: Schema.Struct({ route: AppRoute }),
  message: AppMessage,
}).make({
  init: ($) => ({ route: $.props.route }),
  update: ($, { route }) => $.evolve({ route: () => route }),
  subscriptions: ({ model }) => [
    Router.subscription(AppRoute, model.route, (route) =>
      AppMessage.ChangedRoute({ route }),
    ),
  ],
  view: (h, { route }) =>
    AppShell(h, {
      topNav: HStack(h, { paddingInline: 6, paddingBlock: 3 }).children(
        h.a
          .attr("href", homeHref())
          .class(stylex.props(styles.siteName).className ?? "")
          .children(
            Text(h, { type: "label", weight: "semibold" }).children(
              "astryx-effect",
            ),
          ),
      ),
      children: HStack(h, { vAlign: "start" }).children(
        ComponentsNav(h, route),
        VStack(h, { padding: 8, xstyle: styles.page }).children(page(h, route)),
      ),
    }),
});
