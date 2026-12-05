import { Avatar } from "@astryxdesign/core/Avatar";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

import { STATUS_DOT_STYLE } from "./cases.ts";

export const renderers: Renderers = {
  Avatar: (node) => {
    const { hasStatus, ...props } = node.props;
    return createElement(loose(Avatar), {
      ...props,
      status:
        hasStatus === true
          ? createElement("span", { style: STATUS_DOT_STYLE })
          : undefined,
    });
  },
};
