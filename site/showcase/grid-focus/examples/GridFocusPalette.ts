import {
  borderVars,
  colorVars,
  radiusVars,
  spacingVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { GridFocus } from "astryx-effect/GridFocus.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const HUES = [
  { hue: "red", angle: 25 },
  { hue: "orange", angle: 55 },
  { hue: "yellow", angle: 95 },
  { hue: "green", angle: 145 },
  { hue: "blue", angle: 255 },
  { hue: "purple", angle: 305 },
];
const SHADES = [
  { shade: "Light", lightness: 0.85 },
  { shade: "Medium", lightness: 0.65 },
  { shade: "Dark", lightness: 0.45 },
];
const ROWS = SHADES.map(({ shade, lightness }) =>
  HUES.map(({ hue, angle }) => ({
    id: `${shade} ${hue}`,
    color: `oklch(${String(lightness)} 0.13 ${String(angle)})`,
  })),
);

const styles = stylex.create({
  grid: {
    display: "flex",
    flexDirection: "column",
    gap: spacingVars["--spacing-1"],
  },
  row: { display: "flex", gap: spacingVars["--spacing-1"] },
  swatch: {
    display: "block",
    width: 36,
    height: 36,
    padding: 0,
    borderWidth: borderVars["--border-width"],
    borderStyle: "solid",
    borderColor: colorVars["--color-border"],
    borderRadius: radiusVars["--radius-element"],
    cursor: "pointer",
    outlineWidth: { default: 0, ":focus-visible": 2 },
    outlineStyle: "solid",
    outlineColor: colorVars["--color-accent"],
    outlineOffset: 2,
  },
  picked: {
    boxShadow: `inset 0 0 0 3px ${colorVars["--color-background-surface"]}`,
    borderColor: colorVars["--color-text-primary"],
  },
});

const GridFocusPaletteMessage = UiSchema.TaggedEnum({
  Picked: { id: Schema.String },
});

export const GridFocusPalette = Html.component({
  name: "GridFocusPalette",
  model: Schema.Struct({ picked: Schema.String }),
  message: GridFocusPaletteMessage,
}).make({
  init: () => ({ picked: "Medium blue" }),
  update: (_$, { id }) => ({ picked: id }),
  view: (h, model) =>
    VStack(h, { gap: 2 }).children(
      Text(h, { type: "label" }).children(`Label color: ${model.picked}`),
      GridFocus(h, {
        props: {
          cells: ROWS.flat().map(({ id }) => ({ id })),
          columns: HUES.length,
          initial: model.picked,
        },
        view: (grid) =>
          grid
            .grid(h.div.class(stylex.props(styles.grid).className))
            .attr("aria-label", "Label color")
            .children(
              ROWS.map((row) =>
                grid
                  .row(h.div.class(stylex.props(styles.row).className))
                  .children(
                    row.map(({ id, color }) => {
                      const isPicked = id === model.picked;
                      const swatch = stylex.props(
                        styles.swatch,
                        isPicked && styles.picked,
                      );
                      return grid
                        .cell(h.div)
                        .attr("aria-selected", isPicked ? "true" : "false")
                        .children(
                          grid
                            .item(h.button, id)
                            .attr("type", "button")
                            .attr("aria-label", id)
                            .class(swatch.className)
                            .style({ backgroundColor: color })
                            .on(
                              "click",
                              GridFocusPaletteMessage.Picked({ id }),
                            ),
                        );
                    }),
                  ),
              ),
            ),
      }),
    ),
});
