// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Item`, ported from Astryx 0.7.35 `Item/Item.tsx`: a row with a
 * start slot, a label and description, and an end slot. The styles are
 * copied, since Astryx keeps them private; the port's other rows (`ListItem`,
 * `CheckboxListItem`, `RadioListItem`, the menu rows) draw with them too. The
 * row rings with `focusOwner.ts` while its inner button or link has keyboard
 * focus.
 *
 * With `onPress`, the label and description sit in an invisible `<button>`,
 * the kit's `Button`, as Astryx's do with `onClick`. Astryx's row passes a
 * click anywhere on it to that button; Effect UI's click payload has no
 * target to tell a click on a nested control apart, so here the button's
 * `::after` stretches over the row instead, the start and end slots
 * included. A `Button` or `CheckboxInput` in the end slot is positioned and
 * drawn later, so it keeps its own press, though under a mouse the row paints
 * as pressed too. Any other control in a slot, such as a `Link` or one at the start,
 * loses its clicks to the row. With `href`, the link stretches under both slots. A
 * selected row's `aria-current="true"` goes on that button or link, or on the
 * row without one. A disabled row's button or link keeps its tab stop, with
 * `aria-disabled`, as Astryx's does.
 *
 * Left out: the rules a `role` on the row turns on in Astryx (no inner
 * button, `aria-selected` for `aria-current`), so a row with a role of its
 * own takes no `onPress` or `href` and the caller sets its state attributes;
 * a component as the root; the held-Space press paint and the hit band; the `LinkProvider` router link.
 */

import { touchHitAreaStyles } from "@astryxdesign/core/internal/touchHitArea.stylex";
import type { ItemAlign, ItemDensity } from "@astryxdesign/core/Item";
import {
  colorVars,
  durationVars,
  easeVars,
  radiusVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { interactionOverlayStyles } from "@astryxdesign/core/utils/interactionOverlay.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Types from "effect/Types";
import type * as Html from "effect/ui/html/Html";
import * as KitButton from "effect/ui/kit/Button";
import type * as View from "effect/ui/View";

import { FOCUS_OWNER, focusOwnerStyles } from "./focusOwner.ts";
import {
  elementOf,
  type ElementOf,
  isRenderable,
  type OmittedProps,
  relFor,
  sharedOmissions,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { swipedRow, type SwipeOptions } from "./itemSwipe.ts";
import { PRESSABLE } from "./pressFeedback.ts";

export type { ItemAlign, ItemDensity } from "@astryxdesign/core/Item";

// Copied from Astryx 0.7.35 `Item/Item.tsx`.
export const itemStyles = stylex.create({
  root: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-2"],
    "--_item-inset-inline": spacingVars["--spacing-2"],
    paddingInline: "var(--_item-inset-inline)",
    "--_item-marker-room": "0px",
    position: "relative",
    boxSizing: "border-box",
    textAlign: "start",
    borderRadius: radiusVars["--radius-element"],
  },
  alignStart: {
    alignItems: "flex-start",
  },
  alignFirstLine: {
    alignItems: "baseline",
  },
  firstLineSlot: {
    alignItems: "center",
    "::before": {
      content: stylex.firstThatWorks('"\u200B" / ""', '"\u200B"'),
      inlineSize: 0,
      overflow: "hidden",
      fontSize: typeScaleVars["--text-body-size"],
      lineHeight: typeScaleVars["--text-body-leading"],
    },
  },
  interactive: {
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    transitionProperty: "background-color",
    transitionDuration: durationVars["--duration-fast-min"],
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  highlighted: {
    backgroundColor: colorVars["--color-overlay-hover"],
  },
  selected: {
    backgroundColor: colorVars["--color-accent-muted"],
  },
  disabled: {
    cursor: "default",
    pointerEvents: "none",
  },
  disabledContent: {
    opacity: 0.5,
  },
  centeredAction: {
    justifyContent: "center",
  },
  content: {
    display: "flex",
    flexDirection: "column",
    flex: 1,
    minWidth: 0,
    textAlign: "start",
    // Not Astryx's: the content is a `<label>`, which takes the row's
    // pointer, as Astryx's row does.
    cursor: "inherit",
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
  inlineContent: {
    flexDirection: "row",
    alignItems: "center",
    columnGap: spacingVars["--spacing-1"],
  },
  inlineLabel: {
    flexShrink: 0,
  },
  inlineDescription: {
    flexShrink: 1,
    minWidth: 0,
  },
  label: {
    color: `var(--_item-label-color, ${colorVars["--color-text-primary"]})`,
    fontSize: typeScaleVars["--text-body-size"],
    lineHeight: typeScaleVars["--text-body-leading"],
  },
  description: {
    color: `var(--_item-description-color, ${colorVars["--color-text-secondary"]})`,
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
  },
  singleTruncate: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  multiTruncate: {
    overflow: "hidden",
    display: "-webkit-box",
    WebkitBoxOrient: "vertical",
  },
  lineClamp: (lines: number) => ({ WebkitLineClamp: lines }),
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
  startContent: {
    flex: "0 0 auto",
    display: "flex",
  },
  endContent: {
    flex: "0 0 auto",
    display: "flex",
    marginInlineStart: "auto",
  },
});

// Copied from Astryx 0.7.35 `Item/Item.tsx`.
export const densityStyles = stylex.create({
  compact: {
    paddingBlock: spacingVars["--spacing-1"],
  },
  balanced: {
    paddingBlock: spacingVars["--spacing-2"],
  },
  spacious: {
    paddingBlock: spacingVars["--spacing-3"],
    "--_item-inset-inline": spacingVars["--spacing-3"],
  },
});

const PRESSED_IMAGE = `linear-gradient(${colorVars["--color-overlay-pressed"]}, ${colorVars["--color-overlay-pressed"]})`;

// Copied from Astryx 0.7.35 `privateAttributes/press.stylex.ts`: a highlighted
// row's fill is already the hover tone, so the pointer adds only the press.
const overlayStyles = stylex.create({
  pressOnly: {
    backgroundImage: {
      default: null,
      ':active:where(:not(:disabled,[aria-disabled="true"]))': {
        default: PRESSED_IMAGE,
        "@media (pointer: coarse)": null,
      },
      '[data-astryx-press="on"]': PRESSED_IMAGE,
    },
  },
});

/** The tags an `Item` renders as. */
export type ItemElement = "div" | "li" | "span";

type KitButtonOptions<M> = NonNullable<
  Parameters<typeof KitButton.Button<M>>[1]
>;

/** The props that draw a row, with Astryx's names and values. */
export interface ItemLookProps<M, T extends ItemElement = "div", R = never> {
  /** The primary content; a string stays on one line unless `labelLines` says otherwise. */
  readonly label: View.Input<M, R>;
  /** The element to render, `div` by default. */
  readonly as?: T | undefined;
  /** Before the start slot, such as a list's bullet. */
  readonly marker?: View.Input<M, R> | undefined;
  /** Before the label, such as an icon or an avatar. A control here gets no clicks in a row with `onPress`. */
  readonly startContent?: View.Input<M, R> | undefined;
  /** Below the label; a string stays on one line unless `descriptionLines` says otherwise. */
  readonly description?: View.Input<M, R> | undefined;
  /** After the label, such as a badge or a button. In a row with `onPress`, a `Button` or `CheckboxInput` keeps its clicks, and a `Link` does not. */
  readonly endContent?: View.Input<M, R> | undefined;
  /** How the slots sit against the label; `center` by default. */
  readonly align?: ItemAlign | undefined;
  /** The row's padding; `balanced` by default. */
  readonly density?: ItemDensity | undefined;
  /** The lines the label takes before it truncates. */
  readonly labelLines?: number | undefined;
  /** The lines the description takes before it truncates. */
  readonly descriptionLines?: number | undefined;
  /** `inline` keeps the description on the label's line; `stacked` by default. */
  readonly layout?: "stacked" | "inline" | undefined;
  /** Makes the label and description a link. */
  readonly href?: string | undefined;
  /** The link's `target`. */
  readonly target?: "_blank" | "_self" | undefined;
  /** The link's `rel`. */
  readonly rel?: string | undefined;
  /** Fills the row as a hovered one, for a row that is its parent's active one. */
  readonly isHighlighted?: boolean | undefined;
  /** Fills the row and marks it `aria-current="true"`. */
  readonly isSelected?: boolean | undefined;
  /** Dims the row; its button or link keeps its tab stop and cannot act. */
  readonly isDisabled?: boolean | undefined;
  /** StyleX styles merged after the row's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export interface SwipedItemLookProps<
  M,
  T extends ItemElement = "div",
  R = never,
> extends ItemLookProps<M, T, R> {
  /**
   * Actions a finger's swipe shows beside the row. A disabled row has none.
   * Outside a `List`, put the row in a box with `overflow: clip`.
   */
  readonly swipe: SwipeOptions<M, R>;
}

export interface ItemProps<
  M,
  T extends ItemElement = "div",
  R = never,
> extends ItemLookProps<M, T, R> {
  /** Sent when the row is pressed; makes it a button, whatever its `href`. */
  readonly onPress?: KitButtonOptions<M>["onPress"];
}

export const itemActionOmissions = {
  onClick: { rule: "kit-owns-it", reason: "The kit `Button`'s `onPress`." },
  interactiveRef: {
    rule: "react-runtime",
    reason: "A React ref to a nested control that owns the row's action.",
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

export const ItemOmittedProps = {
  ...itemActionOmissions,
  className: sharedOmissions.className,
  style: sharedOmissions.style,
  ref: sharedOmissions.ref,
} satisfies OmittedProps;

const truncated = (content: unknown, lines: number | undefined) =>
  lines === undefined
    ? typeof content === "string" && itemStyles.singleTruncate
    : lines === 1
      ? itemStyles.singleTruncate
      : [itemStyles.multiTruncate, itemStyles.lineClamp(lines)];

export const pressAreaStyles = stylex.create({
  interactiveSlot: {
    position: {
      default: null,
      ":has(a, button, input, select, textarea, [tabindex])": "relative",
    },
    zIndex: {
      default: null,
      ":has(a, button, input, select, textarea, [tabindex])": 1,
    },
  },
  listTarget: {
    "::after": {
      insetBlockStart: {
        default: 0,
        "@media (pointer: coarse)":
          "max(calc(-1 * var(--_hit-room-block-start)), min(0px, (100% - 44px) / 2))",
      },
      insetBlockEnd: {
        default: 0,
        "@media (pointer: coarse)":
          "max(calc(-1 * var(--_hit-room-block-end)), min(0px, (100% - 44px) / 2))",
      },
    },
  },
  wholeRow: {
    "::after": {
      content: '""',
      position: "absolute",
      inset: 0,
    },
  },
});

/** A row's own control, such as a reorder handle, beside its slots or in one. */
export interface ItemEdgeControl<M, R = never> {
  readonly control: View.Content<M, R>;
  readonly hint?: View.Input<M, R>;
  readonly placement: "start" | "end" | "end-slot";
}

export const itemRow = <M, T extends ItemElement = "div", R = never>(
  h: Html.H<M>,
  props: Omit<ItemProps<M, T, R>, "target" | "xstyle"> & {
    readonly target?: string | undefined;
    readonly xstyle?: stylex.StyleXArray<unknown>;
  },
  {
    hasMarkerColumn,
    edgeControl,
  }: {
    readonly hasMarkerColumn: boolean;
    readonly edgeControl?: ItemEdgeControl<M, R> | undefined;
  },
): ElementOf<M, T, R> => {
  const align = props.align ?? "center";
  const density = props.density ?? "balanced";
  const isHighlighted = props.isHighlighted === true;
  const isSelected = props.isSelected === true;
  const isDisabled = props.isDisabled === true;
  const isButton = props.onPress !== undefined;
  const isLink = !isButton && props.href !== undefined;
  const isInteractive = isButton || isLink;
  const isFirstLine = align === "first-line";
  const isInline = props.layout === "inline" && isRenderable(props.description);
  const current = isSelected ? "true" : undefined;
  const span = (styled: stylex.StyleXArray<unknown>) =>
    withStyleX(elementOf(h, "span"), styled);

  const labelAndDescription = [
    span([
      itemStyles.label,
      isInline && itemStyles.inlineLabel,
      truncated(props.label, props.labelLines),
    ]).children(props.label),
    isRenderable(props.description) &&
      span([
        itemStyles.description,
        isInline && itemStyles.inlineDescription,
        isInline && props.descriptionLines === undefined
          ? itemStyles.singleTruncate
          : truncated(props.description, props.descriptionLines),
      ]).children(props.description),
  ];
  const actionStyles = [
    itemStyles.invisibleAction,
    pressAreaStyles.wholeRow,
    props.as === "li" && !isDisabled && pressAreaStyles.listTarget,
    align === "center" && !isInline && itemStyles.centeredAction,
    isInline && itemStyles.inlineContent,
    isDisabled && itemStyles.disabledContent,
  ];
  const main = isButton
    ? KitButton.Button(h, {
        element: withStyleX(elementOf(h, "button"), actionStyles)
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
          .attr("rel", isDisabled ? undefined : relFor(props.target, props.rel))
          .attr("role", isDisabled ? "link" : undefined)
          .attr("aria-disabled", isDisabled ? "true" : undefined)
          .attr("tabindex", isDisabled ? "0" : undefined)
          .attr("aria-current", current)
          .attr(FOCUS_OWNER, "")
          .children(...labelAndDescription)
      : span([
          itemStyles.content,
          isInline && itemStyles.inlineContent,
          isDisabled && itemStyles.disabledContent,
        ]).children(...labelAndDescription);
  const content = [
    edgeControl?.placement === "start" && edgeControl.control,
    isRenderable(props.startContent) &&
      span([
        itemStyles.startContent,
        isLink && pressAreaStyles.interactiveSlot,
        isFirstLine && itemStyles.firstLineSlot,
      ]).children(props.startContent),
    main.key("main"),
    isRenderable(props.endContent) &&
      span([
        itemStyles.endContent,
        touchHitAreaStyles.rowEnd,
        isLink && pressAreaStyles.interactiveSlot,
        isFirstLine && itemStyles.firstLineSlot,
        isDisabled && itemStyles.disabledContent,
      ]).children(
        props.endContent,
        edgeControl?.placement === "end-slot" && edgeControl.control,
      ),
    edgeControl?.placement === "end" && edgeControl.control,
  ];

  const row = withStyleX(
    withThemeProps(elementOf(h, props.as ?? ("div" as T)), "item", {
      density,
      align,
      highlighted: isHighlighted ? "highlighted" : undefined,
      selected: isSelected ? "selected" : undefined,
      disabled: isDisabled ? "disabled" : undefined,
    }),
    [
      focusOwnerStyles.focusWithinOwner,
      itemStyles.root,
      densityStyles[density],
      align === "start" && itemStyles.alignStart,
      isFirstLine && itemStyles.alignFirstLine,
      isInteractive && itemStyles.interactive,
      isInteractive &&
        (isHighlighted || isSelected
          ? interactionOverlayStyles.backgroundImage
          : interactionOverlayStyles.backgroundColor),
      isInteractive && isHighlighted && !isSelected && overlayStyles.pressOnly,
      isHighlighted && itemStyles.highlighted,
      isSelected && itemStyles.selected,
      isDisabled && itemStyles.disabled,
      props.xstyle,
    ],
  )
    .attr("aria-current", isInteractive ? undefined : current)
    .attr("aria-disabled", isDisabled ? "true" : undefined)
    .children(
      props.marker,
      hasMarkerColumn
        ? span([
            itemStyles.markerContent,
            isFirstLine && itemStyles.markerContentFirstLine,
          ])
            .attr(FOCUS_OWNER, "group")
            .children(...content)
        : content,
      edgeControl?.hint,
    );
  return isInteractive ? row.attr(PRESSABLE, "") : row;
};

/**
 * One row with Astryx's look: a label and description between a start and an
 * end slot. Returns the row's builder, its content already drawn. With `swipe`,
 * returns a component keyed by `swipe.key`.
 */
export function Item<M, T extends ItemElement = "div", R = never>(
  h: Html.H<M>,
  props: ItemProps<M, T, R> & SwipedItemLookProps<M, T, R>,
): View.Child<M, Types.NoInfer<R>>;
export function Item<M, T extends ItemElement = "div", R = never>(
  h: Html.H<M>,
  props: ItemProps<M, T, R> & { readonly swipe?: undefined },
): ElementOf<M, T, R>;
export function Item<M, T extends ItemElement = "div", R = never>(
  h: Html.H<M>,
  {
    swipe,
    ...props
  }: ItemProps<M, T, R> & { readonly swipe?: SwipeOptions<M, R> | undefined },
): ElementOf<M, T, R> | View.Child<M, Types.NoInfer<R>> {
  const row = itemRow(h, props, { hasMarkerColumn: false });
  return swipe === undefined
    ? row
    : swipedRow(h, swipe, { isDisabled: props.isDisabled === true }, row);
}
