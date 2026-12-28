import { Layout, LayoutContent, LayoutPanel } from "@astryxdesign/core/Layout";
import { ResizeHandle, useResizable } from "@astryxdesign/core/Resizable";
import * as stylex from "@stylexjs/stylex";
import { createElement, Fragment } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

import type { ResizeHandleProps } from "./cases.ts";
import { frame } from "./frame.ts";

const Resized = ({
  place = "boxes",
  region: { size, collapsed, ...region },
  handle,
  grip,
}: ResizeHandleProps) => {
  const isVertical = handle.direction === "vertical";
  const resizable = useResizable({
    minSize: region.minSize ?? 50,
    maxSize: region.maxSize ?? Number.POSITIVE_INFINITY,
    collapsible: region.collapsible === true,
    defaultSize: size,
    defaultIsCollapsed: collapsed === true,
    direction: handle.direction ?? "horizontal",
  });
  const separator = createElement(
    loose(ResizeHandle),
    { ...handle, resizable },
    grip,
  );
  if (place !== "boxes") {
    const panel = createElement(loose(LayoutPanel), { resizable }, "Panel");
    return createElement(loose(Layout), {
      xstyle: frame.layout,
      content: createElement(loose(LayoutContent), null, "Content"),
      [place]: createElement(
        Fragment,
        null,
        place === "end" && separator,
        panel,
        place === "start" && separator,
      ),
    });
  }
  const isOverlay = handle.position === "overlay";
  return createElement(
    "div",
    stylex.props(frame.row, isVertical && frame.column),
    createElement(
      "div",
      stylex.props(
        frame.pane,
        isVertical ? frame.height(resizable.size) : frame.width(resizable.size),
      ),
      isOverlay && separator,
    ),
    !isOverlay && separator,
    createElement("div", stylex.props(frame.rest)),
  );
};

export const renderers: Renderers = {
  ResizeHandle: (node) => createElement(Resized, node.props),
};
