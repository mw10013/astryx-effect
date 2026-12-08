import {
  Layout,
  LayoutContent,
  LayoutFooter,
  LayoutHeader,
  LayoutPanel,
} from "@astryxdesign/core/Layout";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

import { layoutFrame } from "./frame.ts";

export const renderers: Renderers = {
  Layout: (node, render) => {
    const { header, start, content, end, footer, ...props } = node.props;
    const slot = (child: typeof header) =>
      child === undefined ? undefined : render(child);
    return createElement(loose(Layout), {
      ...props,
      header: slot(header),
      start: slot(start),
      content: slot(content),
      end: slot(end),
      footer: slot(footer),
      xstyle: layoutFrame.frame,
    });
  },
  LayoutHeader: (node, render) =>
    createElement(
      loose(LayoutHeader),
      { ...node.props },
      ...node.children.map(render),
    ),
  LayoutFooter: (node, render) =>
    createElement(
      loose(LayoutFooter),
      { ...node.props },
      ...node.children.map(render),
    ),
  LayoutContent: (node, render) =>
    createElement(
      loose(LayoutContent),
      { ...node.props },
      ...node.children.map(render),
    ),
  LayoutPanel: (node, render) =>
    createElement(
      loose(LayoutPanel),
      { ...node.props },
      ...node.children.map(render),
    ),
};
