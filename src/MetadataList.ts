// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `MetadataList`, ported from Astryx 0.7.35
 * `MetadataList/MetadataList.tsx` to an Effect UI view function: an optional
 * title over a `<dl>` of labels and values, in one or more columns, with the
 * labels beside or above the values, or in a wrapping row. The styles are
 * copied, since Astryx keeps them private.
 *
 * The items are the third argument, each a `MetadataListItem`'s props, where
 * Astryx takes `MetadataListItem` children; the list draws each with its
 * label position and orientation, which Astryx passes in a context.
 *
 * Left out: the `<dl>`'s `aria-label`,
 * `aria-labelledby` and `aria-describedby`.
 */

import type { MetadataListColumns } from "@astryxdesign/core/MetadataList";
import {
  colorVars,
  fontWeightVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import {
  cssSize,
  elementOf,
  type ElementOf,
  isRenderable,
  type OmittedProps,
  sharedOmissions,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import {
  MetadataListItem,
  type MetadataListItemProps,
  type MetadataListLabelConfig,
  type MetadataListOrientation,
  type MetadataListSettings,
} from "./MetadataListItem.ts";

export type { MetadataListColumns } from "@astryxdesign/core/MetadataList";
export type {
  MetadataListLabelConfig,
  MetadataListOrientation,
} from "./MetadataListItem.ts";

// Copied from Astryx 0.7.35 `MetadataList/MetadataList.tsx`.
const styles = stylex.create({
  contents: { display: "contents" },
  toggleButton: {
    appearance: "none",
    backgroundColor: "transparent",
    borderWidth: 0,
    borderStyle: "none",
    padding: `${spacingVars["--spacing-2"]} 0`,
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    color: colorVars["--color-text-accent"],
    fontSize: typeScaleVars["--text-body-size"],
    lineHeight: typeScaleVars["--text-body-leading"],
    fontWeight: fontWeightVars["--font-weight-medium"],
    fontFamily: "inherit",
    textAlign: "start",
    alignSelf: "flex-start",
  },

  root: {
    display: "flex",
    flexDirection: "column",
  },
  title: {
    marginBottom: spacingVars["--spacing-3"],
  },
  dl: {
    margin: 0,
    padding: 0,
  },
  gridSingle: {
    display: "grid",
    gridTemplateColumns: "auto minmax(0, 1fr)",
    gap: `${spacingVars["--spacing-2"]} ${spacingVars["--spacing-4"]}`,
    alignItems: "baseline",
  },
  gridMulti: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
    gap: spacingVars["--spacing-4"],
  },
  gridStackedSingle: {
    display: "grid",
    gridTemplateColumns: "1fr",
    gap: spacingVars["--spacing-3"],
  },
  gridStackedMulti: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
    gap: spacingVars["--spacing-4"],
  },
  horizontal: {
    display: "flex",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacingVars["--spacing-4"],
  },
});

export interface MetadataListProps<M, R = never> {
  readonly maxNumOfItems?: number | undefined;
  readonly key?: string | undefined;
  /** `single` by default, `multi` fills the width, a number fixes the count. */
  readonly columns?: MetadataListColumns | undefined;
  /**
   * Where the labels sit, and their width beside the values; `start` for a
   * single vertical column, `top` otherwise.
   */
  readonly label?: MetadataListLabelConfig | undefined;
  /** `vertical` by default; `horizontal` is a wrapping row, labels on top. */
  readonly orientation?: MetadataListOrientation | undefined;
  /** Drawn above the list. */
  readonly title?: View.Input<M, R> | undefined;
  /** StyleX styles merged after the root's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const MetadataListOmittedProps = {
  children: {
    rule: "kit-owns-it",
    reason: "The third argument, each item's `MetadataListItem` props.",
  },
  className: sharedOmissions.className,
  style: sharedOmissions.style,
} satisfies OmittedProps;

const ShowAll = Html.component({
  name: "MetadataListShowAll",
  model: Schema.Struct({ expanded: Schema.Boolean }),
  message: UiSchema.TaggedEnum({ Toggled: {} }),
}).make({
  init: () => ({ expanded: false }),
  update: ($) => $.evolve({ expanded: (value) => !value }),
  parts: (p, { expanded }) => ({
    expanded,
    id: p.id("items"),
    trigger: p.part("button", (b) =>
      b
        .attr("type", "button")
        .attr("aria-expanded", expanded ? "true" : "false")
        .attr("aria-controls", p.id("items"))
        .on("click", { _tag: "Toggled" }),
    ),
  }),
});

/**
 * Labels and values with Astryx's look. Returns the root's builder, its
 * title and list already drawn.
 */
export const MetadataList = <M, R = never>(
  h: Html.H<M>,
  props: MetadataListProps<M, R>,
  items: readonly MetadataListItemProps<M, R>[],
): ElementOf<M, "div", R> => {
  const columns = props.columns ?? "single";
  const orientation = props.orientation ?? "vertical";
  const isHorizontal = orientation === "horizontal";
  const isMultiColumn =
    columns === "multi" || (typeof columns === "number" && columns > 1);
  const labelPosition =
    props.label?.position ?? (isMultiColumn ? "top" : "start");
  const isStacked = labelPosition === "top";
  const isSingle = columns === "single" || columns === 1;
  const gridStyle = isHorizontal
    ? styles.horizontal
    : isStacked
      ? isSingle
        ? styles.gridStackedSingle
        : styles.gridStackedMulti
      : isSingle
        ? styles.gridSingle
        : styles.gridMulti;
  const width = props.label?.width;
  const labelWidth = cssSize(width);
  const gridTemplateColumns = isHorizontal
    ? undefined
    : typeof columns === "number" && columns > 1
      ? isStacked
        ? `repeat(${String(columns)}, 1fr)`
        : `repeat(${String(columns)}, auto minmax(0, 1fr))`
      : !isStacked && labelWidth !== undefined
        ? `${labelWidth} minmax(0, 1fr)`
        : undefined;
  const list: MetadataListSettings = {
    labelPosition: isHorizontal ? "top" : labelPosition,
    orientation,
  };
  const drawItems = (visible: readonly MetadataListItemProps<M, R>[]) =>
    withStyleX(
      elementOf(h, "dl"),
      [styles.dl, gridStyle],
      gridTemplateColumns === undefined ? {} : { gridTemplateColumns },
    ).children(...visible.flatMap((item) => MetadataListItem(h, item, list)));
  const limit = isHorizontal ? undefined : props.maxNumOfItems;
  return withStyleX(
    withThemeProps(elementOf(h, "div"), "metadata-list", {
      columns: String(columns),
      orientation,
    }),
    [styles.root, props.xstyle],
  ).children(
    isRenderable(props.title) &&
      withStyleX(elementOf(h, "div"), [styles.title]).children(props.title),
    limit === undefined || items.length <= limit
      ? drawItems(items)
      : ShowAll(h, {
          key: props.key,
          view: ({ expanded, id, trigger }) =>
            withStyleX(elementOf(h, "div"), styles.contents).children(
              drawItems(expanded ? items : items.slice(0, limit)).attr(
                "id",
                id,
              ),
              trigger(
                withStyleX(elementOf(h, "button"), styles.toggleButton),
              ).children(expanded ? "Show less" : "Show more"),
            ),
        }),
  );
};
