import { Badge } from "#astryx-effect/Badge.ts";
import { Selector } from "#astryx-effect/Selector.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  Selector: (h, { props: { hasBadges, ...props } }) => {
    const badge =
      hasBadges === true
        ? ({ label }: { readonly label: string }) =>
            Badge(h, { label, variant: "blue" })
        : undefined;
    return Selector(h, { ...props, renderOption: badge, renderValue: badge });
  },
};
