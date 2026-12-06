import { HoverCard } from "@astryxdesign/core/HoverCard";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import * as stylex from "@stylexjs/stylex";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

const PLACEMENT = {
  top: "above",
  bottom: "below",
  "inline-start": "start",
  "inline-end": "end",
} as const;

/** A link drawn as the port draws its trigger without the underline. */
const link = (label: string, width: number | undefined) => {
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
        ...(width !== undefined && { display: "inline-block", width }),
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
      triggerWidth,
    },
  }) =>
    createElement(
      loose(HoverCard),
      {
        content,
        ...(side !== undefined && { placement: PLACEMENT[side] }),
        ...(align !== undefined && { alignment: align }),
        ...(hasHoverIndication !== undefined && { hasHoverIndication }),
      },
      isLink === true ? link(trigger, triggerWidth) : trigger,
    ),
};
