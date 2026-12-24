import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { AppShell } from "astryx-effect/AppShell.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { SideNav, type SideNavRenderMode } from "astryx-effect/SideNav.ts";
import { SideNavItem } from "astryx-effect/SideNavItem.ts";
import { Text } from "astryx-effect/Text.ts";
import { TopNavItem } from "astryx-effect/TopNavItem.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as Router from "effect/ui/Router";
import * as UiSchema from "effect/ui/UiSchema";

import "./icons.ts";
import { ComponentPage } from "./pages/ComponentPage.ts";
import { Home } from "./pages/Home.ts";
import { TemplatePage } from "./pages/TemplatePage.ts";
import { AppRoute, componentHref, homeHref, templateHref } from "./routes.ts";
import { findShowcase, SHOWCASES } from "./showcase.ts";
import { findTemplate, TEMPLATES } from "./templates.ts";

const AppMessage = UiSchema.TaggedEnum({
  ChangedRoute: { route: AppRoute },
  RequestedOpenNav: {},
  RequestedCloseNav: {},
});

const styles = stylex.create({
  // A definite height, so the template's own `minHeight: 100%` fills the
  // window.
  fullWindow: { height: "100dvh" },
  siteName: {
    color: colorVars["--color-text-primary"],
    textDecoration: "none",
  },
});

/** The top nav's sections; the side nav lists the current one's pages. */
type Section = "components" | "templates";

const sectionOf = (route: AppRoute): Section =>
  route._tag === "Template" || route._tag === "TemplateFull"
    ? "templates"
    : "components";

const SectionNav = <M>(h: Html.H<M>, route: AppRoute) => {
  const section = sectionOf(route);
  return HStack(h, { as: "nav", gap: 1, vAlign: "center" })
    .attr("aria-label", "Sections")
    .children(
      TopNavItem(h, {
        label: "Components",
        href: homeHref(),
        isSelected: section === "components",
      }),
      TopNavItem(h, {
        label: "Templates",
        href: templateHref(TEMPLATES[0]?.slug ?? ""),
        isSelected: section === "templates",
      }),
    );
};

const PagesNav = <M>(
  h: Html.H<M>,
  route: AppRoute,
  renderMode: SideNavRenderMode,
) =>
  sectionOf(route) === "templates"
    ? SideNav(h, {
        renderMode,
        children: TEMPLATES.map((template) =>
          SideNavItem(h, {
            label: template.name,
            href: templateHref(template.slug),
            isSelected:
              route._tag === "Template" && route.params.slug === template.slug,
          }),
        ),
      }).attr("aria-label", "Templates")
    : SideNav(h, {
        renderMode,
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
    case "Template":
    case "TemplateFull": {
      const template = findTemplate(route.params.slug);
      return template === undefined ? NotFound(h) : TemplatePage(h, template);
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
  model: Schema.Struct({ route: AppRoute, isNavOpen: Schema.Boolean }),
  message: AppMessage,
}).make({
  init: ($) => ({ route: $.props.route, isNavOpen: false }),
  update: {
    ChangedRoute: ($, { route }) =>
      $.evolve({ route: () => route, isNavOpen: false }),
    RequestedOpenNav: ($) => $.evolve({ isNavOpen: true }),
    RequestedCloseNav: ($) => $.evolve({ isNavOpen: false }),
  },
  subscriptions: ({ model }) => [
    Router.subscription(AppRoute, model.route, (route) =>
      AppMessage.ChangedRoute({ route }),
    ),
  ],
  view: (h, { route, isNavOpen }) => {
    if (route._tag === "TemplateFull") {
      const template = findTemplate(route.params.slug);
      if (template !== undefined) {
        return h.div
          .class(stylex.props(styles.fullWindow).className ?? "")
          .children(template.render(h));
      }
    }
    return AppShell(h, {
      // A function of the render mode, so the phone bar puts its menu button
      // after it, as Astryx's TopNav does. It puts nothing in the drawer.
      topNav: (renderMode) =>
        renderMode.startsWith("drawer")
          ? undefined
          : HStack(h, {
              paddingInline: 6,
              paddingBlock: 3,
              gap: 6,
              vAlign: "center",
            }).children(
              h.a
                .attr("href", homeHref())
                .class(stylex.props(styles.siteName).className ?? "")
                .children(
                  Text(h, { type: "label", weight: "semibold" }).children(
                    "astryx-effect",
                  ),
                ),
              SectionNav(h, route),
            ),
      sideNav: (renderMode) => PagesNav(h, route, renderMode),
      mobileNav: {
        props: { open: isNavOpen },
        onEmit: {
          RequestedOpen: () => AppMessage.RequestedOpenNav(),
          RequestedClose: () => AppMessage.RequestedCloseNav(),
        },
      },
      contentPadding: 8,
      children: page(h, route),
    });
  },
});
