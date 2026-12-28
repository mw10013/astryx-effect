// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `FormLayout`, ported from Astryx 0.7.35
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
 * Astryx's fields read `defaultOptionality` from that context too. Here the
 * fields are the third argument, a function of the layout, and each field
 * takes it as its `formLayout`, as `InputGroup` hands its members their
 * group. A field the default makes required is required as `isRequired`
 * makes it: where a port passes `isRequired` as the kit's `required`, the
 * browser checks it in a form, where Astryx sets only `aria-required`. A
 * nested layout hands its own defaults; pass the outer one to the fields of
 * a row that only arranges them.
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
import type * as View from "effect/ui/View";

import type { FormLayoutDefaults, FormOptionality } from "./fieldParts.ts";
import { formLayoutMarker } from "./formLayoutMarker.stylex.ts";
import {
  elementOf,
  type ElementOf,
  type OmittedProps,
  sharedOmissions,
  withStyleX,
  withThemeProps,
} from "./internal.ts";

export type { FormLayoutDefaults, FormOptionality } from "./fieldParts.ts";

export type FormLayoutDirection =
  | "vertical"
  | "horizontal"
  | "horizontal-labels";

// Copied from Astryx 0.7.35 `FormLayout/FormLayout.tsx`.
const HORIZONTAL_LABELS_COLLAPSE = "@media (max-width: 480px)";

// Copied from Astryx 0.7.35 `FormLayout/FormLayout.tsx`.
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
  /**
   * The state the fields take unless one says otherwise: under `optional`
   * only an `isRequired` field shows a marker, and under `required` only an
   * `isOptional` one, while the rest are required. Reaches the fields the
   * third argument draws.
   */
  readonly defaultOptionality?: FormOptionality | undefined;
  /** StyleX styles for layout: margins, positioning, sizing. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const FormLayoutOmittedProps = {
  children: sharedOmissions.children,
  defaultEntryErrorBehavior: {
    rule: "kit-owns-it",
    reason:
      "No field here raises an entry error: the kit's date, time and number fields revert text they can't read, so DateInput, DateTimeInput, TimeInput and NumberInput leave out `entryErrorBehavior`.",
  },
} satisfies OmittedProps;

/**
 * Arranges the form fields. `fields` draws them, each given the layout as
 * its `formLayout`; without it, the caller chains `.children(...)` on the
 * returned `div` builder. It is not a `<form>`: wrap it in one for
 * submission. When fields need different services, the caller writes them all
 * as `R`: `FormLayout<Msg, A | B>(...)`.
 */
export const FormLayout = <M, R = never>(
  h: Html.H<M>,
  props: FormLayoutProps = {},
  fields?: (layout: FormLayoutDefaults) => View.Children<M, R>,
): ElementOf<M, "div", R> => {
  const direction = props.direction ?? "vertical";
  const root = withStyleX(
    withThemeProps(elementOf(h, "div"), "form-layout", { direction }),
    [
      formLayoutMarker,
      styles.base,
      direction === "horizontal" && styles.horizontal,
      direction === "horizontal-labels" && styles.horizontalLabels,
      props.xstyle,
    ],
  );
  return fields === undefined
    ? root
    : root.children(fields({ defaultOptionality: props.defaultOptionality }));
};
