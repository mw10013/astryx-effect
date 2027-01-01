import { HoverCard } from "@astryxdesign/core/HoverCard";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import * as stylex from "@stylexjs/stylex";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

import { CUSTOM_SURFACE } from "./surface.ts";

const PLACEMENT = {
  top: "above",
  bottom: "below",
  "inline-start": "start",
  "inline-end": "end",
} as const;

/** A link drawn as the port draws its trigger without the underline. */
const link = (label: string) => {
  const { className, style } = stylex.props(focusOutlineStyles.focusVisible);
  return createElement(
    "a",
    {
      href: "#",
      className,
      style: {
        ...style,
        color: "inherit",
        textDecorationLine: "none",
      },
    },
    label,
  );
};

export const renderers: Renderers = {
  HoverCard: ({
    props: {
      trigger,
      content,
      side,
      align,
      hasHoverIndication,
      isLink,
      customSurface,
    },
  }) =>
    createElement(
      loose(HoverCard),
      {
        content,
        ...(customSurface === true && CUSTOM_SURFACE),
        ...(side !== undefined && { placement: PLACEMENT[side] }),
        ...(align !== undefined && { alignment: align }),
        ...(hasHoverIndication !== undefined && { hasHoverIndication }),
      },
      isLink === true ? link(trigger) : trigger,
    ),
};
