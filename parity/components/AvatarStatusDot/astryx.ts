import { Avatar, AvatarStatusDot } from "@astryxdesign/core/Avatar";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";
export const renderers: Renderers = {
  AvatarStatusDot: ({ props: { size, variant, hasIcon } }) =>
    createElement(loose(Avatar), {
      name: "Ada Hale",
      size,
      status: createElement(loose(AvatarStatusDot), {
        variant,
        icon: hasIcon
          ? createElement(
              "svg",
              { width: "100%", height: "100%", viewBox: "0 0 10 10" },
              createElement("path", {
                d: "M5 0L10 10H0Z",
                fill: "currentColor",
              }),
            )
          : undefined,
      }),
    }),
};
