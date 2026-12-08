import {
  Layout,
  LayoutContent,
  LayoutFooter,
  LayoutHeader,
  LayoutPanel,
} from "#astryx-effect/Layout.ts";
import type { Renderers } from "#parity/effect.ts";

import { layoutFrame } from "./frame.ts";

export const renderers: Renderers = {
  Layout: (h, node, render) => {
    const { header, start, content, end, footer, ...props } = node.props;
    const slot = (child: typeof header) =>
      child === undefined ? undefined : render(child);
    return Layout(h, {
      ...props,
      header: slot(header),
      start: slot(start),
      content: slot(content),
      end: slot(end),
      footer: slot(footer),
      xstyle: layoutFrame.frame,
    });
  },
  LayoutHeader: (h, node, render) =>
    LayoutHeader(h, node.props, node.children.map(render)),
  LayoutFooter: (h, node, render) =>
    LayoutFooter(h, node.props, node.children.map(render)),
  LayoutContent: (h, node, render) =>
    LayoutContent(h, node.props).children(...node.children.map(render)),
  LayoutPanel: (h, node, render) =>
    LayoutPanel(h, node.props).children(...node.children.map(render)),
};
