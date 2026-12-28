import { Button } from "@astryxdesign/core/Button";
import { Lightbox } from "@astryxdesign/core/Lightbox";
import { createElement, useState } from "react";

import type { Renderers } from "#parity/astryx.ts";
import type { NodeOf } from "#parity/cases.ts";
import { loose } from "#parity/shared/astryx.ts";

import { BOX_HEIGHT, OPEN_LABEL } from "./cases.ts";

/** The button that opens the lightbox, with its open state and index. */
const LiveLightbox = ({ node }: { readonly node: NodeOf<"Lightbox"> }) => {
  const [isOpen, setOpen] = useState(false);
  const [index, setIndex] = useState(node.props.index ?? 0);
  return createElement(
    "div",
    { style: { height: `${String(BOX_HEIGHT)}px` } },
    createElement(loose(Button), {
      label: OPEN_LABEL,
      onClick: () => {
        setOpen(true);
      },
    }),
    createElement(loose(Lightbox), {
      media: node.props.media,
      hasZoom: node.props.hasZoom,
      index,
      onIndexChange: setIndex,
      isOpen,
      onOpenChange: setOpen,
    }),
  );
};

export const renderers: Renderers = {
  Lightbox: (node) => createElement(LiveLightbox, { node }),
};
