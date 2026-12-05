// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `ListItem`, ported from Astryx 0.7.19 `List/ListItem.tsx` and the
 * `Item/Item.tsx` row it draws: an `<li>` with a start slot, the label and
 * description, and an end slot. The row is `item.ts`'s `Item` look; the
 * list-row, marker and Item styles `item.ts` lacks are copied, since Astryx
 * keeps them private, and so is the focus-owner ring of
 * `privateAttributes/focusOwner.stylex.ts`, which rings the row while its
 * inner button or link has keyboard focus.
 *
 * Astryx's row reads its list's `density`, `hasDividers`, `edge` and
 * `listStyle` from a React context; here `List` passes them as the third
 * argument.
 *
 * With `onPress`, the label and description sit in an invisible `<button>`,
 * the kit's `Button`, as Astryx's do with `onClick`. Astryx's row passes a
 * click anywhere on it to that button; Effect UI's click payload has no
 * target to tell a click on a nested control apart, so here the button's
 * `::after` stretches over the row instead, the start and end slots
 * included. With `href`, they sit in an invisible `<a>`. A selected row's
 * `aria-current="true"` goes on that button or link, or on the row without
 * one. A disabled row's button or link keeps its tab stop, with
 * `aria-disabled`, as Astryx's does.
 *
 * Left out: the reorder handle and swipe actions; delegating the row to a
 * nested control (`interactiveRef`); the touch press paint and hit band; the
 * `LinkProvider` router link.
 */

import type { ItemAlign } from "@astryxdesign/core/Item";
import {
  borderVars,
  colorVars,
  focusVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { interactionOverlayStyles } from "@astryxdesign/core/utils/interactionOverlay.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import * as KitButton from "effect/ui/kit/Button";
import type * as View from "effect/ui/View";

import {
  elementOf,
  type ElementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { densityStyles, type ItemDensity, itemStyles } from "./item.ts";

export type { ItemAlign as ListItemAlign } from "@astryxdesign/core/Item";
export type ListDensity = ItemDensity;
export type ListEdge = "padded" | "flush" | "outset" | "bleed";
export type ListStyle = "none" | "disc" | "decimal" | "circle";

/** What a row reads from its `List`, which Astryx passes in a context. */
export interface ListSettings {
  readonly density: ListDensity;
  readonly hasDividers: boolean;
  readonly edge: ListEdge;
  readonly listStyle: ListStyle;
}

/** A row outside a `List`, as Astryx draws one without its context. */
const NO_LIST: ListSettings = {
  density: "balanced",
  hasDividers: false,
  edge: "padded",
  listStyle: "none",
};

// Copied from Astryx 0.7.19 `List/ListItem.tsx`.
const styles = stylex.create({
  numberColumns: {
    display: {
      default: "flex",
      "@supports (grid-template-columns: subgrid)": "grid",
    },
    gridTemplateColumns: "subgrid",
    gridColumn: "1 / -1",
  },
  withCounter: {
    counterIncrement: "astryx-list",
  },
  edgeFlush: {
    "--_item-inset-inline": "0px",
  },
  edgeOutset: {
    marginInlineStart:
      "max(var(--container-padding-inline-start, 0px) - var(--_item-inset-inline), 0px)",
    marginInlineEnd:
      "max(var(--container-padding-inline-end, 0px) - var(--_item-inset-inline), 0px)",
  },
  edgeBleed: {
    paddingInlineStart:
      "max(var(--container-padding-inline-start, 0px), var(--_item-inset-inline))",
    paddingInlineEnd:
      "max(var(--container-padding-inline-end, 0px), var(--_item-inset-inline))",
    borderRadius: 0,
    borderStartStartRadius: {
      default: null,
      ":first-child": "var(--_list-corner-start-start, 0px)",
    },
    borderStartEndRadius: {
      default: null,
      ":first-child": "var(--_list-corner-start-end, 0px)",
    },
    borderEndStartRadius: {
      default: null,
      ":last-child": "var(--_list-corner-end-start, 0px)",
    },
    borderEndEndRadius: {
      default: null,
      ":last-child": "var(--_list-corner-end-end, 0px)",
    },
  },
  withDivider: {
    borderBlockEndWidth: borderVars["--border-width"],
    borderBlockEndStyle: "solid",
    borderBlockEndColor: colorVars["--color-border"],
    ":last-child": {
      borderBlockEndWidth: 0,
    },
  },
  noRadius: {
    borderRadius: 0,
  },
});

const MARKER_DOT_SIZE = 6;
const COUNTER_HANG = "calc(-1 * var(--_item-inset-inline))";

// Copied from Astryx 0.7.19 `List/ListItem.tsx`.
const markerStyles = stylex.create({
  container: {
    alignSelf: "baseline",
    boxSizing: "border-box",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    width: spacingVars["--spacing-4"],
    marginInlineEnd: "var(--_item-marker-room)",
    marginTop: `calc((1em * ${typeScaleVars["--text-body-leading"]} - ${String(MARKER_DOT_SIZE)}px) / 2)`,
  },
  dot: {
    width: MARKER_DOT_SIZE,
    height: MARKER_DOT_SIZE,
    borderRadius: "50%",
    backgroundColor: colorVars["--color-text-primary"],
  },
  circle: {
    width: MARKER_DOT_SIZE,
    height: MARKER_DOT_SIZE,
    borderRadius: "50%",
    borderWidth: 1,
    borderStyle: "solid",
    borderColor: colorVars["--color-text-primary"],
    backgroundColor: "transparent",
  },
  number: {
    alignSelf: "baseline",
    display: "flex",
    justifyContent: "flex-end",
    flexShrink: 0,
    color: colorVars["--color-text-primary"],
    fontSize: typeScaleVars["--text-body-size"],
    lineHeight: typeScaleVars["--text-body-leading"],
    fontVariantNumeric: "tabular-nums",
    minWidth: spacingVars["--spacing-4"],
    width: "auto",
    whiteSpace: "nowrap",
  },
  decimal: {
    "::before": {
      content: 'counter(astryx-list) "."',
      marginInlineStart: COUNTER_HANG,
    },
  },
});

// Copied from Astryx 0.7.19 `Item/Item.tsx`; `item.ts` lacks them.
// `stretched` is the port's: the button's `::after` covers the row.
const rowStyles = stylex.create({
  markerContent: {
    display: "flex",
    flex: 1,
    minWidth: 0,
    alignItems: "inherit",
    alignSelf: "stretch",
    gap: "inherit",
    paddingInlineStart: "var(--_item-marker-room)",
  },
  markerContentFirstLine: {
    alignSelf: "baseline",
  },
  selected: {
    backgroundColor: colorVars["--color-accent-muted"],
  },
  invisibleAction: {
    cursor: {
      default: "inherit",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    color: "inherit",
    display: "flex",
    flexDirection: "column",
    flex: 1,
    minWidth: 0,
    textAlign: "start",
    textDecoration: "none",
    outline: "none",
  },
  stretched: {
    "::after": {
      content: '""',
      position: "absolute",
      inset: 0,
    },
  },
});

// Copied from Astryx 0.7.19 `privateAttributes/focusOwner.stylex.ts`.
const FOCUS_OWNER = "data-astryx-focus-owner";
const OWNER_FOCUSED =
  ':has(> [data-astryx-focus-owner]:focus-visible, > [data-astryx-focus-owner="group"] > [data-astryx-focus-owner]:focus-visible)';
const focusOwnerStyles = stylex.create({
  focusWithinOwner: {
    outlineWidth: {
      default: "0",
      [OWNER_FOCUSED]: focusVars["--focus-outline-width"],
    },
    outlineStyle: {
      default: "none",
      [OWNER_FOCUSED]: focusVars["--focus-outline-style"],
    },
    outlineColor: {
      default: null,
      [OWNER_FOCUSED]: focusVars["--focus-outline-color"],
    },
    outlineOffset: {
      default: "0",
      [OWNER_FOCUSED]: focusVars["--focus-outline-offset"],
    },
  },
});

type KitButtonOptions<M> = NonNullable<
  Parameters<typeof KitButton.Button<M>>[1]
>;

/** The props that draw a row, with Astryx's names and values. */
export interface ListItemLookProps<M> {
  /** The primary content; a string stays on one line. */
  readonly label: View.Input<M>;
  /** Below the label; a string stays on one line. */
  readonly description?: View.Input<M> | undefined;
  /** Before the label, such as an icon or an avatar. */
  readonly startContent?: View.Input<M> | undefined;
  /** After the label, such as a badge or a chevron. */
  readonly endContent?: View.Input<M> | undefined;
  /** Makes the label and description a link. */
  readonly href?: string | undefined;
  /** The link's `target`. */
  readonly target?: string | undefined;
  /** The link's `rel`. */
  readonly rel?: string | undefined;
  /** How the slots sit against the label; `center` by default. */
  readonly align?: ItemAlign | undefined;
  /** Dims the row; its button or link keeps its tab stop and cannot act. */
  readonly isDisabled?: boolean | undefined;
  /** Fills the row and marks it `aria-current="true"`. */
  readonly isSelected?: boolean | undefined;
  /** StyleX styles merged after the row's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export interface ListItemProps<M> extends ListItemLookProps<M> {
  /** Sent when the row is pressed; makes it a button. */
  readonly onPress?: KitButtonOptions<M>["onPress"];
}

export const ListItemOmittedProps = {
  onClick: { rule: "kit-owns-it", reason: "The kit `Button`'s `onPress`." },
  interactiveRef: {
    rule: "react-runtime",
    reason: "A React ref to a nested control that owns the row's action.",
  },
  itemKey: {
    rule: "out-of-scope",
    reason: "Keys a row for `List`'s reordering, which the port leaves out.",
  },
  swipe: {
    rule: "out-of-scope",
    reason: "The touch swipe actions and their panels.",
  },
  swipeActions: {
    rule: "out-of-scope",
    reason: "Deprecated form of `swipe`.",
  },
  swipeBehavior: {
    rule: "out-of-scope",
    reason: "Deprecated form of `swipe`'s options.",
  },
} satisfies OmittedProps;

const BLANK_TARGET_REL_TOKENS = ["noopener", "noreferrer"];

/** Astryx's `computeTargetAndRel`: a `_blank` link always gets `noopener noreferrer`. */
const relOf = (target: string | undefined, rel: string | undefined) => {
  if (target !== "_blank") return rel;
  const tokens = rel?.split(/\s+/u).filter(Boolean) ?? [];
  return [
    ...tokens,
    ...BLANK_TARGET_REL_TOKENS.filter((token) => !tokens.includes(token)),
  ].join(" ");
};

/** Astryx's `isRenderable`: nothing, a boolean and `""` draw nothing. */
const isRenderable = (input: unknown): boolean =>
  input !== undefined &&
  input !== null &&
  typeof input !== "boolean" &&
  input !== "" &&
  !(Array.isArray(input) && input.length === 0);

/**
 * One row of a `List` with Astryx's look. `list` is the list's settings,
 * which `List` passes; without it, the row draws as Astryx's does outside a
 * list. Returns the `<li>` builder, its content already drawn.
 */
export const ListItem = <M>(
  h: Html.H<M>,
  props: ListItemProps<M>,
  list: ListSettings = NO_LIST,
): ElementOf<M, "li"> => {
  const { density, hasDividers, edge, listStyle } = list;
  const align = props.align ?? "center";
  const isDisabled = props.isDisabled === true;
  const isSelected = props.isSelected === true;
  const isButton = props.onPress !== undefined;
  const isLink = !isButton && props.href !== undefined;
  const isInteractive = isButton || isLink;
  const isFirstLine = align === "first-line";
  const usesNumberColumns = listStyle === "decimal";
  const current = isSelected ? "true" : undefined;
  const span = (styled: stylex.StyleXArray<unknown>) =>
    withStyleX(elementOf(h, "span"), styled);

  const marker =
    listStyle === "none"
      ? null
      : listStyle === "decimal"
        ? span([markerStyles.number, markerStyles.decimal])
        : span([markerStyles.container]).children(
            span([
              listStyle === "disc" ? markerStyles.dot : markerStyles.circle,
            ]),
          );
  const labelAndDescription = [
    span([
      itemStyles.label,
      typeof props.label === "string" && itemStyles.singleTruncate,
    ]).children(props.label),
    isRenderable(props.description) &&
      span([
        itemStyles.description,
        typeof props.description === "string" && itemStyles.singleTruncate,
      ]).children(props.description),
  ];
  const actionStyles = [
    rowStyles.invisibleAction,
    isDisabled && itemStyles.disabledContent,
  ];
  const main = isButton
    ? KitButton.Button(h, {
        element: withStyleX(elementOf(h, "button"), [
          ...actionStyles,
          rowStyles.stretched,
        ])
          .attr("aria-current", current)
          .attr(FOCUS_OWNER, "")
          .children(...labelAndDescription),
        props: isDisabled
          ? { disabled: true, focusableWhenDisabled: true }
          : undefined,
        onPress: props.onPress,
      })
    : isLink
      ? withStyleX(elementOf(h, "a"), actionStyles)
          .attr("href", isDisabled ? undefined : props.href)
          .attr("target", isDisabled ? undefined : props.target)
          .attr("rel", isDisabled ? undefined : relOf(props.target, props.rel))
          .attr("role", isDisabled ? "link" : undefined)
          .attr("aria-disabled", isDisabled ? "true" : undefined)
          .attr("tabindex", isDisabled ? "0" : undefined)
          .attr("aria-current", current)
          .attr(FOCUS_OWNER, "")
          .children(...labelAndDescription)
      : span([
          itemStyles.content,
          isDisabled && itemStyles.disabledContent,
        ]).children(...labelAndDescription);
  const content = [
    isRenderable(props.startContent) &&
      span([
        itemStyles.startContent,
        isFirstLine && itemStyles.firstLineSlot,
      ]).children(props.startContent),
    main,
    isRenderable(props.endContent) &&
      span([
        itemStyles.endContent,
        isFirstLine && itemStyles.firstLineSlot,
        isDisabled && itemStyles.disabledContent,
      ]).children(props.endContent),
  ];

  return withStyleX(
    withThemeProps(
      withThemeProps(elementOf(h, "li"), "item", {
        density,
        align,
        selected: isSelected ? "selected" : undefined,
        disabled: isDisabled ? "disabled" : undefined,
      }),
      "list-item",
      {},
    ),
    [
      focusOwnerStyles.focusWithinOwner,
      itemStyles.root,
      densityStyles[density],
      align === "start" && itemStyles.alignStart,
      isFirstLine && itemStyles.alignFirstLine,
      isInteractive && itemStyles.interactive,
      isInteractive &&
        (isSelected
          ? interactionOverlayStyles.backgroundImage
          : interactionOverlayStyles.backgroundColor),
      isSelected && rowStyles.selected,
      isDisabled && itemStyles.disabled,
      usesNumberColumns && styles.numberColumns,
      listStyle !== "none" && styles.withCounter,
      hasDividers && styles.withDivider,
      hasDividers && styles.noRadius,
      edge === "flush" && styles.edgeFlush,
      edge === "outset" && styles.edgeOutset,
      edge === "bleed" && styles.edgeBleed,
      props.xstyle,
    ],
  )
    .attr("aria-current", isInteractive ? undefined : current)
    .attr("aria-disabled", isDisabled ? "true" : undefined)
    .children(
      marker,
      usesNumberColumns
        ? span([
            rowStyles.markerContent,
            isFirstLine && rowStyles.markerContentFirstLine,
          ])
            .attr(FOCUS_OWNER, "group")
            .children(...content)
        : content,
    );
};
