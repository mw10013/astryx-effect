import { MobileNav } from "#astryx-effect/MobileNav.ts";
import type { Renderers } from "#parity/effect.ts";

import { mobileNavBody } from "./cases.ts";

export const renderers: Renderers = {
  MobileNav: (h, { props: { isModal, ...props } }) =>
    MobileNav(h, {
      ...props,
      header: "Workspace",
      children: mobileNavBody,
      props: { open: isModal },
      onEmit: {
        RequestedOpen: () => undefined,
        RequestedClose: () => undefined,
        Settled: () => undefined,
        Snapped: () => undefined,
      },
    }),
};
