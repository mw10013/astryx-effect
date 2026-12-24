import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

import { AppShell } from "#astryx-effect/AppShell.ts";
import { TopNav, type TopNavRenderMode } from "#astryx-effect/TopNav.ts";
import type { Child, NodeOf } from "#parity/cases.ts";
import type { Render, Renderers } from "#parity/effect.ts";

import { shellFrame } from "./shell.ts";

/**
 * A `TopNav` drawn as the shell names it, with each `TopNavItem` given the
 * same mode, as Astryx's shell hands them both its render mode in context.
 */
const drawTopNav = <M>(
  h: Html.H<M>,
  node: NodeOf<"TopNav">,
  renderMode: TopNavRenderMode,
  render: Render<M>,
) => {
  const { heading, startContent, centerContent, endContent, ...props } =
    node.props;
  const withMode = (child: Child): Child =>
    typeof child !== "string" && child.component === "TopNavItem"
      ? { ...child, props: { ...child.props, renderMode } }
      : child;
  const slot = (children: readonly Child[] | undefined) =>
    children?.map((child) => render(withMode(child)));
  return TopNav(h, {
    ...props,
    renderMode,
    heading: heading === undefined ? undefined : render(heading),
    startContent: slot(startContent),
    centerContent: slot(centerContent),
    endContent: slot(endContent),
  });
};

const ShellMessage = UiSchema.TaggedEnum({
  RequestedOpenNav: {},
  RequestedCloseNav: {},
});

/** The shell with its drawer's `open` in its Model, as an app holds it. */
const Shell = Html.component({
  name: "Shell",
  props: Schema.Struct({ node: Schema.Unknown, render: Schema.Unknown }),
  model: Schema.Struct({ isNavOpen: Schema.Boolean }),
  message: ShellMessage,
}).make({
  init: () => ({ isNavOpen: false }),
  update: {
    RequestedOpenNav: ($) => $.evolve({ isNavOpen: true }),
    RequestedCloseNav: ($) => $.evolve({ isNavOpen: false }),
  },
  view: (h, model) => {
    const node = h.props.node as NodeOf<"AppShell">;
    const render = h.props.render as Render<typeof ShellMessage.Type>;
    const { topNav, banner, sideNav, ...props } = node.props;
    return AppShell(h, {
      ...props,
      // A TopNav takes the phone bar's menu button, as Astryx's does.
      topNav:
        topNav === undefined
          ? undefined
          : topNav.component === "TopNav"
            ? (renderMode) => drawTopNav(h, topNav, renderMode, render)
            : render(topNav),
      banner: banner === undefined ? undefined : render(banner),
      sideNav:
        sideNav === undefined
          ? undefined
          : (renderMode) =>
              render({ ...sideNav, props: { ...sideNav.props, renderMode } }),
      mobileNav: {
        props: { open: model.isNavOpen },
        onEmit: {
          RequestedOpen: () => ShellMessage.RequestedOpenNav(),
          RequestedClose: () => ShellMessage.RequestedCloseNav(),
        },
      },
      xstyle: shellFrame.frame,
      children: node.children.map(render),
    });
  },
});

export const renderers: Renderers = {
  AppShell: (h, node, render) => Shell(h, { props: { node, render } }),
};
