import { TransferListSelector } from "#astryx-effect/TransferListSelector.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  TransferListSelector: (h, { props }) => TransferListSelector(h, props),
};
