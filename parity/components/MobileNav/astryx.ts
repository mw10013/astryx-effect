import { MobileNav } from "@astryxdesign/core/MobileNav";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

import { mobileNavBody } from "./cases.ts";

export const renderers: Renderers = {
  MobileNav: ({ props: { isModal, ...props } }) =>
    createElement(
      loose(MobileNav),
      {
        isOpen: isModal,
        onOpenChange: () => undefined,
        header: "Workspace",
        ...props,
      },
      mobileNavBody,
    ),
};
