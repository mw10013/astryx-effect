// Copyright (c) Meta Platforms, Inc. and affiliates.

import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";

import { fitChartLabel } from "./chartLabelFit.ts";
import { AXIS_TITLE_ALLOWANCE, type Layout } from "./chartLayout.ts";
import { classOf } from "./internal.ts";
import { cutTextDirection } from "./textDirection.ts";

const FONT_SIZE = 12;
const styles = stylex.create({
  title: {
    fontSize: "12px",
    fill: colorVars["--color-text-secondary"],
  },
});

export const chartAxisTitles = <M>(
  h: Html.H<M>,
  plot: Layout,
  titles: {
    readonly bottom?: string | undefined;
    readonly left?: string | undefined;
  },
) => {
  const bottom = titles.bottom?.trim()
    ? plot.width === null
      ? titles.bottom
      : fitChartLabel(titles.bottom, plot.plotWidth, FONT_SIZE)
    : undefined;
  const left = titles.left?.trim()
    ? fitChartLabel(titles.left, plot.plotHeight, FONT_SIZE)
    : undefined;
  const text = h.svgText.class(classOf(styles.title)).attrs({
    "text-anchor": "middle",
    "dominant-baseline": "central",
    "aria-hidden": "true",
  });
  return [
    bottom &&
      h.svg
        .attrs({
          y: String(
            plot.plotHeight + plot.margin.bottom - AXIS_TITLE_ALLOWANCE,
          ),
          width: plot.width === null ? "100%" : String(plot.plotWidth),
          height: String(AXIS_TITLE_ALLOWANCE),
          overflow: "hidden",
        })
        .children(
          text
            .attrs({
              x: "50%",
              y: String(AXIS_TITLE_ALLOWANCE / 2),
              direction: cutTextDirection(titles.bottom),
            })
            .children(bottom),
        ),
    left &&
      text
        .attrs({
          transform: `translate(${String(AXIS_TITLE_ALLOWANCE / 2 - plot.margin.left)},${String(plot.plotHeight / 2)}) rotate(-90)`,
          direction: cutTextDirection(titles.left),
        })
        .children(left),
  ];
};
