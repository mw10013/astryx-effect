import { Button } from "#astryx-effect/Button.ts";
import { Toolbar } from "#astryx-effect/Toolbar.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  Toolbar: (h, node) => {
    const { start, center, end, label, ...look } = node.props;
    const all = [...(start ?? []), ...(center ?? []), ...(end ?? [])];
    return Toolbar(h, {
      ...look,
      label,
      props: { items: all.map((value) => ({ value })) },
      ...Object.fromEntries(
        (
          [
            ["startContent", start],
            ["centerContent", center],
            ["endContent", end],
          ] as const
        ).flatMap(([slot, labels]) =>
          labels === undefined
            ? []
            : [
                [
                  slot,
                  (
                    toolbar: Parameters<
                      NonNullable<Parameters<typeof Toolbar>[1]["startContent"]>
                    >[0],
                  ) =>
                    labels.map((value) =>
                      Button(h, {
                        label: value,
                        variant: "secondary",
                        element: toolbar.button({ element: h.button, value }),
                      }),
                    ),
                ],
              ],
        ),
      ),
    });
  },
};
