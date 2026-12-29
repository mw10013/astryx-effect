/** The custom properties that carry a `LayerInset` to the CSS that reads it. */

import * as Schema from "effect/Schema";

const Length = Schema.optional(Schema.Union([Schema.Number, Schema.String]));

export const LayerInset = Schema.Struct({
  blockStart: Length,
  blockEnd: Length,
  inlineStart: Length,
  inlineEnd: Length,
});

/** The room a bar over each viewport edge takes: pixels, or a CSS length. */
export type LayerInset = typeof LayerInset.Type;

const PROPERTIES = [
  ["blockStart", "--astryx-layer-inset-block-start"],
  ["blockEnd", "--astryx-layer-inset-block-end"],
  ["inlineStart", "--astryx-layer-inset-inline-start"],
  ["inlineEnd", "--astryx-layer-inset-inline-end"],
] as const satisfies readonly (readonly [keyof LayerInset, `--${string}`])[];

/** An edge left out keeps what is set around it. */
export const layerInsetStyle = (inset: LayerInset): Record<string, string> =>
  Object.fromEntries(
    PROPERTIES.flatMap(([edge, property]) => {
      const length = inset[edge];
      return length === undefined || length === ""
        ? []
        : [
            [
              property,
              typeof length === "number" ? `${String(length)}px` : length,
            ],
          ];
    }),
  );
