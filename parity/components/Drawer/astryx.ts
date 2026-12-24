import { Button } from "@astryxdesign/core/Button";
import { Drawer, DrawerHeader } from "@astryxdesign/core/Drawer";
import { Layout, LayoutContent } from "@astryxdesign/core/Layout";
import { createElement, type ReactNode, useState } from "react";

import type { Renderers } from "#parity/astryx.ts";
import type { NodeOf } from "#parity/cases.ts";
import { loose } from "#parity/shared/astryx.ts";

import type { DrawerProps } from "./cases.ts";

const drawer = (
  props: DrawerProps,
  isOpen = true,
  onOpenChange: (isOpen: boolean) => void = () => undefined,
): ReactNode =>
  createElement(
    loose(Drawer),
    {
      ...props.drawer,
      hasScrim: props.hasScrim,
      label: "Details",
      isOpen,
      onOpenChange,
    },
    createElement(loose(Layout), {
      header:
        props.header === undefined
          ? undefined
          : createElement(loose(DrawerHeader), {
              title: props.header.title,
              subtitle: props.header.subtitle,
              onOpenChange: props.header.hasClose ? onOpenChange : undefined,
            }),
      content: createElement(loose(LayoutContent), null, props.body),
    }),
  );

export const renderers: Renderers = {
  Drawer: (node) => drawer(node.props),
};

/** A button that opens the drawer, with its open state, as the gallery draws it. */
const LiveDrawer = ({ node }: { readonly node: NodeOf<"Drawer"> }) => {
  const [isOpen, setOpen] = useState(false);
  return createElement(
    "div",
    null,
    createElement(loose(Button), {
      label: "Open drawer",
      onClick: () => {
        setOpen(true);
      },
    }),
    drawer(node.props, isOpen, setOpen),
  );
};

export const liveRenderers: Renderers = {
  Drawer: (node) => createElement(LiveDrawer, { node }),
};
