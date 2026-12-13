// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `FormLayout`, ported from Astryx 0.7.23
 * `FormLayout/FormLayout.tsx`: a `div` that arranges form fields, stacked
 * (`vertical`, the default), side by side in equal columns (`horizontal`),
 * or with each label beside its control (`horizontal-labels`, which stacks
 * again at 480px and below). Layouts nest, as a horizontal row of name fields
 * inside a vertical form. Its styles are copied, since Astryx keeps them
 * private.
 *
 * Astryx hands the direction to its fields through React context. Here the
 * root carries `data-direction` on `formLayoutMarker`, and the fields drawn
 * with `TextField` (`TextInput`, `TextArea`, `Selector`, `NumberInput` and
 * the other field ports) take the `horizontal-labels` look from it in CSS.
 *
 * Left out: a field takes the `horizontal-labels` look from any such
 * ancestor, not the nearest layout, so a layout nested inside one keeps its
 * fields in the outer grid's cells, where Astryx's nearest context would
 * stack them. Astryx too asks that `horizontal-labels` be the outermost
 * layout.
 */

import { spacingVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";

import { formLayoutMarker } from "./formLayoutMarker.stylex.ts";
import {
  elementOf,
  type ElementOf,
  type OmittedProps,
  sharedOmissions,
  withStyleX,
  withThemeProps,
} from "./internal.ts";

export type FormLayoutDirection =
  | "vertical"
  | "horizontal"
  | "horizontal-labels";

// Copied from Astryx 0.7.23 `FormLayout/FormLayout.tsx`.
const HORIZONTAL_LABELS_COLLAPSE = "@media (max-width: 480px)";

// Copied from Astryx 0.7.23 `FormLayout/FormLayout.tsx`.
const styles = stylex.create({
  base: {
    display: "flex",
    flexDirection: "column",
    gap: spacingVars["--spacing-4"],
  },
  horizontal: {
    display: "grid",
    gridAutoFlow: "column",
    gridAutoColumns: "1fr",
  },
  horizontalLabels: {
    display: {
      default: "grid",
      [HORIZONTAL_LABELS_COLLAPSE]: "flex",
    },
    gridTemplateColumns: "auto 1fr",
    gap: {
      default: `${spacingVars["--spacing-3"]} ${spacingVars["--spacing-4"]}`,
      [HORIZONTAL_LABELS_COLLAPSE]: spacingVars["--spacing-4"],
    },
    alignItems: {
      default: "start",
      [HORIZONTAL_LABELS_COLLAPSE]: "stretch",
    },
  },
});

export interface FormLayoutProps {
  /** How the fields are arranged: `vertical` by default. */
  readonly direction?: FormLayoutDirection | undefined;
  /** StyleX styles for layout: margins, positioning, sizing. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const FormLayoutOmittedProps = {
  children: sharedOmissions.children,
  defaultOptionality: {
    rule: "react-runtime",
    reason:
      "Astryx's fields read it from React context to hide the indicator that restates it; set `isOptional` or `isRequired` on the fields that are the exception.",
  },
  defaultEntryErrorBehavior: {
    rule: "react-runtime",
    reason:
      "Astryx's inputs read it from React context; set `entryErrorBehavior` on each DateInput, DateTimeInput, TimeInput or NumberInput.",
  },
} satisfies OmittedProps;

/**
 * Arranges the form fields chained as its children. Returns the `div`'s
 * builder, so the caller chains `.children(...)`. It is not a `<form>`: wrap
 * it in one for submission.
 */
export const FormLayout = <M>(
  h: Html.H<M>,
  props: FormLayoutProps = {},
): ElementOf<M, "div"> => {
  const direction = props.direction ?? "vertical";
  return withStyleX(
    withThemeProps(elementOf(h, "div"), "form-layout", { direction }),
    [
      formLayoutMarker,
      styles.base,
      direction === "horizontal" && styles.horizontal,
      direction === "horizontal-labels" && styles.horizontalLabels,
      props.xstyle,
    ],
  );
};
