// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `MetadataListItem`, ported from Astryx 0.7.35
 * `MetadataList/MetadataListItem.tsx`: a label, with an optional icon, and
 * its value. Side by side, the label is a `<dt>` and the value a `<dd>`, two
 * cells of the list's grid; stacked, a `<div>` holds both. The styles are
 * copied, since Astryx keeps them private.
 *
 * Astryx's item reads its list's label position and orientation from a React
 * context; here `MetadataList` passes them as the third argument.
 */

import {
  colorVars,
  fontWeightVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

import {
  elementOf,
  type OmittedProps,
  sharedOmissions,
  withStyleX,
  withThemeProps,
} from "./internal.ts";

export type MetadataListOrientation = "vertical" | "horizontal";
export type MetadataListLabelPosition = "start" | "top";

/** Where the labels sit, and their width beside the values. */
export interface MetadataListLabelConfig {
  readonly position?: MetadataListLabelPosition | undefined;
  /** A number is pixels; a string is any CSS length. */
  readonly width?: number | string | undefined;
}

/** What an item reads from its `MetadataList`, which Astryx passes in a context. */
export interface MetadataListSettings {
  readonly labelPosition: MetadataListLabelPosition;
  readonly orientation: MetadataListOrientation;
}

/** An item outside a `MetadataList`, as Astryx draws one without its context. */
const NO_LIST: MetadataListSettings = {
  labelPosition: "start",
  orientation: "vertical",
};

// Copied from Astryx 0.7.35 `MetadataList/MetadataListItem.tsx`.
const VALUE_OVERFLOW_WRAP = "break-word";

// Copied from Astryx 0.7.35 `MetadataList/MetadataListItem.tsx`.
const styles = stylex.create({
  label: {
    color: colorVars["--color-text-secondary"],
    fontSize: typeScaleVars["--text-body-size"],
    lineHeight: typeScaleVars["--text-body-leading"],
    fontWeight: fontWeightVars["--font-weight-medium"],
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-2"],
    margin: 0,
    padding: 0,
    minHeight: 24,
    wordBreak: "break-word",
  },
  value: {
    color: colorVars["--color-text-primary"],
    fontSize: typeScaleVars["--text-body-size"],
    lineHeight: typeScaleVars["--text-body-leading"],
    margin: 0,
    padding: 0,
    minHeight: 24,
    overflowWrap: VALUE_OVERFLOW_WRAP,
  },
  stackedWrapper: {
    display: "flex",
    flexDirection: "column",
    gap: spacingVars["--spacing-0-5"],
    minWidth: 0,
  },
  stackedLabel: {
    color: colorVars["--color-text-secondary"],
    fontSize: typeScaleVars["--text-body-size"],
    lineHeight: typeScaleVars["--text-body-leading"],
    fontWeight: fontWeightVars["--font-weight-medium"],
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-2"],
    margin: 0,
    padding: 0,
    wordBreak: "break-word",
  },
  stackedValue: {
    color: colorVars["--color-text-primary"],
    fontSize: typeScaleVars["--text-body-size"],
    lineHeight: typeScaleVars["--text-body-leading"],
    margin: 0,
    padding: 0,
    overflowWrap: VALUE_OVERFLOW_WRAP,
  },
  iconWrapper: {
    display: "inline-flex",
    alignItems: "center",
    flexShrink: 0,
    color: colorVars["--color-text-secondary"],
  },
});

export interface MetadataListItemProps<M, R = never> {
  /** The label text. */
  readonly label: string;
  /** The value. */
  readonly children: View.Input<M, R>;
  /** Drawn before the label. */
  readonly icon?: View.Input<M, R> | undefined;
  /** StyleX styles for the label `<dt>` side by side, or the stacked wrapper. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const MetadataListItemOmittedProps = {
  className: sharedOmissions.className,
  style: sharedOmissions.style,
  ref: sharedOmissions.ref,
} satisfies OmittedProps;

/** Astryx's `isRenderable`: nothing, a boolean and `""` draw nothing. */
const isRenderable = (input: unknown): boolean =>
  input !== undefined &&
  input !== null &&
  typeof input !== "boolean" &&
  input !== "";

/**
 * One label and value with Astryx's look. `list` is the list's settings,
 * which `MetadataList` passes. Returns the `<dt>` and `<dd>` side by side, or
 * the stacked wrapper, for the list's `<dl>`.
 */
export const MetadataListItem = <M, R = never>(
  h: Html.H<M>,
  props: MetadataListItemProps<M, R>,
  list: MetadataListSettings = NO_LIST,
): View.Children<M, R> => {
  const isStacked =
    list.labelPosition === "top" || list.orientation === "horizontal";
  const labelContent = [
    isRenderable(props.icon) &&
      withStyleX(elementOf(h, "span"), [styles.iconWrapper]).children(
        props.icon,
      ),
    props.label,
  ];
  if (isStacked) {
    return [
      withStyleX(
        withThemeProps(elementOf(h, "div"), "metadata-list-item", {}),
        [styles.stackedWrapper, props.xstyle],
      ).children(
        withStyleX(elementOf(h, "dt"), [styles.stackedLabel]).children(
          ...labelContent,
        ),
        withStyleX(elementOf(h, "dd"), [styles.stackedValue]).children(
          props.children,
        ),
      ),
    ];
  }
  return [
    withStyleX(withThemeProps(elementOf(h, "dt"), "metadata-list-item", {}), [
      styles.label,
      props.xstyle,
    ]).children(...labelContent),
    withStyleX(elementOf(h, "dd"), [styles.value]).children(props.children),
  ];
};
