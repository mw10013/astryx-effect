import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

import { elementOf, withStyleX } from "#astryx-effect/internal.ts";
import { Layout, LayoutContent, LayoutPanel } from "#astryx-effect/Layout.ts";
import {
  regionSize,
  type ResizableRegion,
} from "#astryx-effect/resizableRegion.ts";
import {
  type ResizeHandleProps as PortProps,
  ResizeHandle,
} from "#astryx-effect/ResizeHandle.ts";
import type { NodeOf } from "#parity/cases.ts";
import type { Renderers } from "#parity/effect.ts";

import type { ResizeHandleProps } from "./cases.ts";
import { frame } from "./frame.ts";

const resized = <M>(
  h: Html.H<M>,
  { place = "boxes", region, handle, grip }: ResizeHandleProps,
  onEmit: PortProps<M>["onEmit"],
) => {
  const isVertical = handle.direction === "vertical";
  const resizable: ResizableRegion = {
    ...region,
    direction: handle.direction ?? "horizontal",
  };
  const separator = ResizeHandle(h, {
    ...handle,
    resizable,
    onEmit,
    children: grip,
  });
  if (place !== "boxes") {
    const panel = LayoutPanel(h, { resizable }).children("Panel");
    return Layout(h, {
      xstyle: frame.layout,
      content: LayoutContent(h).children("Content"),
      ...(place === "end"
        ? { end: [separator, panel] }
        : { start: [panel, separator] }),
    });
  }
  const size = Number(regionSize(resizable));
  const isOverlay = handle.position === "overlay";
  return withStyleX(elementOf(h, "div"), [
    frame.row,
    isVertical && frame.column,
  ]).children(
    withStyleX(elementOf(h, "div"), [
      frame.pane,
      isVertical ? frame.height(size) : frame.width(size),
    ]).children(isOverlay && separator),
    !isOverlay && separator,
    withStyleX(elementOf(h, "div"), [frame.rest]),
  );
};

export const renderers: Renderers = {
  ResizeHandle: (h, node) =>
    resized(h, node.props, {
      Resized: () => undefined,
      Committed: () => undefined,
      Toggled: () => undefined,
    }),
};

const LiveMessage = UiSchema.TaggedEnum({
  Resized: { size: Schema.Number },
  Toggled: { collapsed: Schema.Boolean },
});

/** The case with its size in a Model, as the gallery draws it. */
const LiveResizeHandle = Html.component({
  name: "LiveResizeHandle",
  props: Schema.Struct({ node: Schema.Unknown }),
  model: Schema.Struct({ size: Schema.Number, collapsed: Schema.Boolean }),
  message: LiveMessage,
}).make({
  init: ({ props: { node } }) => {
    const { region } = (node as NodeOf<"ResizeHandle">).props;
    return { size: region.size, collapsed: region.collapsed === true };
  },
  update: {
    Resized: ($, { size }) => $.evolve({ size }),
    Toggled: ($, { collapsed }) => $.evolve({ collapsed }),
  },
  view: (h, model) => {
    const { props } = h.props.node as NodeOf<"ResizeHandle">;
    return resized(
      h,
      { ...props, region: { ...props.region, ...model } },
      {
        Resized: LiveMessage.Resized,
        Committed: () => undefined,
        Toggled: LiveMessage.Toggled,
      },
    );
  },
});

export const liveRenderers: Renderers = {
  ResizeHandle: (h, node) => LiveResizeHandle(h, { props: { node } }),
};
