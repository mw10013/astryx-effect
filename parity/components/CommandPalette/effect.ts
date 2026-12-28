import { CommandPalette } from "#astryx-effect/CommandPalette.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  CommandPalette: (h, { props: { isModal, ...props } }) =>
    CommandPalette(h, {
      ...props,
      // Astryx's inline palette leaves focus where it is.
      props:
        isModal === true
          ? { open: true }
          : { open: true, topLayer: false, initialFocus: false },
      onEmit: { RequestedClose: () => undefined, Picked: () => undefined },
    }),
};
