/** The looks more than one part of the page gives its buttons. */

import {
  borderVars,
  colorVars,
  fontWeightVars,
  radiusVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";

/** A toggle that sits among the selectors, in their border and type. */
export const chipStyles = stylex.create({
  chrome: {
    flexShrink: 0,
    borderWidth: borderVars["--border-width"],
    borderStyle: "solid",
    borderColor: colorVars["--color-border-emphasized"],
    borderRadius: radiusVars["--radius-element"],
    fontWeight: fontWeightVars["--font-weight-normal"],
  },
  off: {
    backgroundColor: colorVars["--color-background-surface"],
    color: colorVars["--color-text-secondary"],
  },
});

/** A button that reads as a link, beside text a real button would outweigh. */
export const textButtonStyles = stylex.create({
  root: {
    height: "auto",
    minHeight: 0,
    paddingBlock: 0,
    paddingInline: 0,
    borderRadius: 0,
    color: colorVars["--color-text-accent"],
    fontSize: typeScaleVars["--text-body-size"],
    fontWeight: typeScaleVars["--text-body-weight"],
    lineHeight: typeScaleVars["--text-body-leading"],
  },
  supporting: {
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
  },
});
