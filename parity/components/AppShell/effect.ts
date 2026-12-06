import type * as Html from "effect/ui/html/Html";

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

export const renderers: Renderers = {
  AppShell: (h, node, render) => {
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
      xstyle: shellFrame.frame,
      children: node.children.map(render),
    });
  },
};
