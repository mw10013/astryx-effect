import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

import { Button } from "#astryx-effect/Button.ts";
import { Drawer, DrawerHeader } from "#astryx-effect/Drawer.ts";
import { Layout, LayoutContent } from "#astryx-effect/Layout.ts";
import type { NodeOf } from "#parity/cases.ts";
import type { Renderers } from "#parity/effect.ts";

import type { DrawerProps } from "./cases.ts";

const drawer = <M>(
  h: Html.H<M>,
  props: DrawerProps,
  isOpen = true,
  closed?: M,
) =>
  Drawer(
    h,
    {
      ...props.drawer,
      label: "Details",
      props: {
        open: isOpen,
        ...(props.hasScrim === false && {
          modal: false,
          disablePointerDismissal: true,
        }),
      },
      onEmit: {
        RequestedOpen: () => undefined,
        RequestedClose: () => closed,
        Settled: () => undefined,
        Snapped: () => undefined,
      },
    },
    (parts) =>
      Layout(h, {
        header:
          props.header === undefined
            ? undefined
            : DrawerHeader(h, parts, props.header),
        content: LayoutContent(h).children(props.body),
      }),
  );

export const renderers: Renderers = {
  Drawer: (h, node) => drawer(h, node.props),
};

const LiveMessage = UiSchema.TaggedEnum({
  OpenChanged: { isOpen: Schema.Boolean },
});

/**
 * A button that opens the drawer, with its open state in its Model, as the
 * gallery draws it.
 */
const LiveDrawer = Html.component({
  name: "LiveDrawer",
  props: Schema.Struct({ node: Schema.Unknown }),
  model: Schema.Struct({ isOpen: Schema.Boolean }),
  message: LiveMessage,
}).make({
  init: () => ({ isOpen: false }),
  update: ($, { isOpen }) => $.evolve({ isOpen }),
  view: (h, model) => {
    const node = h.props.node as NodeOf<"Drawer">;
    return h.div.children(
      Button(h, {
        label: "Open drawer",
        onPress: LiveMessage.OpenChanged({ isOpen: true }),
      }),
      drawer(
        h,
        node.props,
        model.isOpen,
        LiveMessage.OpenChanged({ isOpen: false }),
      ),
    );
  },
});

export const liveRenderers: Renderers = {
  Drawer: (h, node) => LiveDrawer(h, { props: { node } }),
};
