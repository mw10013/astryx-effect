// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `EmptyState`, ported from Astryx 0.7.35 `EmptyState/EmptyState.tsx`
 * to an Effect UI view function: an optional decorative icon, a title at
 * `headingLevel` and an optional description, then an optional row of
 * actions. The styles are copied, since Astryx keeps them private.
 *
 * After page load, announce the title and description once when they
 * appear or change. A surrounding live region speaks for itself.
 */

import {
  colorVars,
  fontWeightVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import type * as Html from "effect/ui/html/Html";
import * as Mount from "effect/ui/Mount";
import type * as View from "effect/ui/View";

import { speakOutside } from "./Announcement.ts";
import { type HeadingLevel, LEVEL_TO_TAG } from "./Heading.ts";
import {
  elementOf,
  type ElementOf,
  isRenderable,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";

// Copied from Astryx 0.7.35 `EmptyState/EmptyState.tsx`.
const styles = stylex.create({
  container: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    textAlign: "center",
    gap: spacingVars["--spacing-4"],
    paddingBlock: spacingVars["--spacing-8"],
    paddingInline: spacingVars["--spacing-6"],
  },
  containerCompact: {
    gap: spacingVars["--spacing-2"],
    paddingBlock: spacingVars["--spacing-4"],
    paddingInline: spacingVars["--spacing-4"],
  },
  title: {
    margin: 0,
    fontFamily: "inherit",
    fontSize: typeScaleVars["--text-large-size"],
    fontWeight: fontWeightVars["--font-weight-semibold"],
    lineHeight: typeScaleVars["--text-large-leading"],
    color: colorVars["--color-text-primary"],
  },
  titleCompact: {
    fontSize: typeScaleVars["--text-label-size"],
    lineHeight: typeScaleVars["--text-label-leading"],
  },
  description: {
    margin: 0,
    fontFamily: "inherit",
    fontSize: typeScaleVars["--text-body-size"],
    fontWeight: fontWeightVars["--font-weight-normal"],
    lineHeight: typeScaleVars["--text-body-leading"],
    color: colorVars["--color-text-secondary"],
  },
  descriptionCompact: {
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
  },
  textGroup: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    maxWidth: "360px",
  },
  actions: {
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    gap: spacingVars["--spacing-2"],
    marginTop: spacingVars["--spacing-1"],
  },
  actionsCompact: {
    flexDirection: "column",
  },
});

export const SpeakEmptyState = Mount.make(
  "EmptyState.Speak",
  { args: { message: Schema.String } },
  (group: HTMLElement, _args, changes) =>
    speakOutside(
      group,
      changes.pipe(
        Stream.map(({ message }) =>
          group.ownerDocument.readyState === "complete" ? message : undefined,
        ),
      ),
    ),
);

export type EmptyStateHeadingLevel = HeadingLevel;

export interface EmptyStateProps<M, R = never> {
  /** The primary message, drawn as a heading. */
  readonly title: string;
  /** Secondary text below the title. */
  readonly description?: string | undefined;
  /** An icon or illustration above the title, hidden from assistive tech. */
  readonly icon?: View.Input<M, R> | undefined;
  /** Buttons below the description: a row, or a column when compact. */
  readonly actions?: View.Input<M, R> | undefined;
  /** The title's element, `h1` to `h6`; 3 by default. Its size stays the same. */
  readonly headingLevel?: EmptyStateHeadingLevel | undefined;
  /** Less spacing and smaller text, for constrained spaces. */
  readonly isCompact?: boolean | undefined;
  /** StyleX styles merged after the container's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const EmptyStateOmittedProps = {} satisfies OmittedProps;

/**
 * A placeholder for a content area with no data. Returns the container's
 * builder, its content already drawn.
 */
export const EmptyState = <M, R = never>(
  h: Html.H<M>,
  props: EmptyStateProps<M, R>,
): ElementOf<M, "div", R> => {
  const isCompact = props.isCompact === true;
  const variant = isCompact ? "compact" : undefined;
  const div = (styled: stylex.StyleXArray<unknown>) =>
    withStyleX(elementOf(h, "div"), styled);
  return withStyleX(
    withThemeProps(elementOf(h, "div"), "empty-state", { variant }),
    [styles.container, isCompact && styles.containerCompact, props.xstyle],
  ).children(
    isRenderable(props.icon) &&
      h.div.attr("aria-hidden", "true").children(props.icon),
    div(styles.textGroup)
      .onMount(
        SpeakEmptyState({
          message: [props.title, props.description]
            .join(" ")
            .replaceAll(/\s+/gu, " ")
            .trim(),
        }),
      )
      .children(
        withThemeProps(
          withStyleX(elementOf(h, LEVEL_TO_TAG[props.headingLevel ?? 3]), [
            styles.title,
            isCompact && styles.titleCompact,
          ]),
          "empty-state-title",
          { variant },
        ).children(props.title),
        isRenderable(props.description) &&
          withThemeProps(
            div([styles.description, isCompact && styles.descriptionCompact]),
            "empty-state-description",
            { variant },
          ).children(props.description),
      ),
    isRenderable(props.actions) &&
      div([styles.actions, isCompact && styles.actionsCompact]).children(
        props.actions,
      ),
  );
};
