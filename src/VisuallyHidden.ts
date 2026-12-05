// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `VisuallyHidden`, ported from Astryx 0.7.19
 * `VisuallyHidden/VisuallyHidden.tsx`: its children stay in the accessibility
 * tree and take no space on screen. The clip block is copied, since Astryx
 * keeps it private.
 *
 * Left out: `xstyle`, which Astryx accepts and ignores.
 */

import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";

import {
  elementOf,
  type ElementOf,
  type OmittedProps,
  sharedOmissions,
  withStyleX,
} from "./internal.ts";

/** The tags a `VisuallyHidden` renders as: `div` for block content or a live region. */
export type VisuallyHiddenElement = "span" | "div" | "p" | "h1" | "h2" | "h3";

// Copied from Astryx 0.7.19 `VisuallyHidden/VisuallyHidden.tsx`. Other ports hide their own parts with it.
export const visuallyHiddenStyles = stylex.create({
  visuallyHidden: {
    position: "absolute",
    width: 1,
    height: 1,
    margin: -1,
    padding: 0,
    overflow: "hidden",
    clip: "rect(0, 0, 0, 0)",
    whiteSpace: "nowrap",
    borderStyle: "none",
    insetBlockStart: 0,
    insetInlineStart: 0,
    pointerEvents: "none",
    userSelect: "none",
  },
});

export interface VisuallyHiddenProps<T extends VisuallyHiddenElement = "span"> {
  /** The element to render, `span` by default. */
  readonly as?: T | undefined;
}

export const VisuallyHiddenOmittedProps = {
  children: sharedOmissions.children,
} satisfies OmittedProps;

/**
 * Content for assistive technology only: the name of an icon-only control,
 * an `aria-live` region, or context a screen reader needs. Returns the
 * builder, so the caller chains `.children(...)` and any `aria-*` attribute.
 */
export const VisuallyHidden = <M, T extends VisuallyHiddenElement = "span">(
  h: Html.H<M>,
  props: VisuallyHiddenProps<T> = {},
): ElementOf<M, T> =>
  withStyleX(
    elementOf(h, props.as ?? ("span" as T)),
    visuallyHiddenStyles.visuallyHidden,
  );
