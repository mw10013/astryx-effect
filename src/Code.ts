// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's inline `Code`, ported from Astryx 0.7.35 `Code/Code.tsx`: a
 * `<code>` in the monospace font on a muted fill. `CodeBlock` draws a block
 * of code. The styles are copied, since Astryx keeps them private.
 */

import type { CodeColor, CodeSize } from "@astryxdesign/core/Code";
import {
  colorVars,
  radiusVars,
  spacingVars,
  typeScaleVars,
  typographyVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";

import {
  elementOf,
  type ElementOf,
  type OmittedProps,
  sharedOmissions,
  withStyleX,
  withThemeProps,
} from "./internal.ts";

export type { CodeColor, CodeSize } from "@astryxdesign/core/Code";

// Copied from Astryx 0.7.35 `Code/Code.tsx`.
const styles = stylex.create({
  base: {
    fontFamily: typographyVars["--font-family-code"],
    fontSize: typeScaleVars["--text-code-size"],
    lineHeight: "inherit",
    backgroundColor: colorVars["--color-background-muted"],
    paddingInline: spacingVars["--spacing-1"],
    paddingBlock: spacingVars["--spacing-0"],
    borderRadius: radiusVars["--radius-inner"],
    wordBreak: "normal",
    overflowWrap: "anywhere",
    "--_astryx-text-overflow-wrap": "anywhere",
  },
});

// Copied from Astryx 0.7.35 `Code/Code.tsx`.
const colorStyles = stylex.create({
  primary: { color: colorVars["--color-text-primary"] },
  secondary: { color: colorVars["--color-text-secondary"] },
  inherit: { color: "inherit" },
});

// Copied from Astryx 0.7.35 `Code/Code.tsx`.
const sizeStyles = stylex.create({
  inherit: { fontSize: "inherit", lineHeight: "inherit" },
});

export interface CodeProps {
  /** `primary` by default. */
  readonly color?: CodeColor | undefined;
  /** `inherit` takes the size of the text around it, such as a heading's. */
  readonly size?: CodeSize | undefined;
  /** StyleX styles merged after the code's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const CodeOmittedProps = {
  children: sharedOmissions.children,
  className: sharedOmissions.className,
  style: sharedOmissions.style,
  ref: sharedOmissions.ref,
} satisfies OmittedProps;

/** Code inside a line of text. Returns the `<code>`'s builder, which reads left to right. */
export const Code = <M>(
  h: Html.H<M>,
  props: CodeProps = {},
): ElementOf<M, "code"> => {
  const { color = "primary", size } = props;
  return withStyleX(
    withThemeProps(elementOf(h, "code"), "code", { color, size }),
    [
      styles.base,
      colorStyles[color],
      size !== undefined && sizeStyles[size],
      props.xstyle,
    ],
  ).attr("dir", "ltr");
};
