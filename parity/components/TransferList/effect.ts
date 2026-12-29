import { TransferList } from "#astryx-effect/TransferList.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  TransferList: (h, { props }) => TransferList(h, props),
};
