import { Avatar } from "#astryx-effect/Avatar.ts";
import type { Renderers } from "#parity/effect.ts";
export const renderers: Renderers = {
  AvatarStatusDot: (h, { props: { size, variant, hasIcon } }) =>
    Avatar(h, {
      name: "Ada Hale",
      size,
      status: {
        dot: {
          variant,
          icon: hasIcon
            ? h.svg
                .attrs({ width: "100%", height: "100%", viewBox: "0 0 10 10" })
                .children(
                  h.path.attrs({ d: "M5 0L10 10H0Z", fill: "currentColor" }),
                )
            : undefined,
        },
      },
    }),
};
