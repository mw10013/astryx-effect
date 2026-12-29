// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `OverflowList`, ported from Astryx 0.7.35
 * `OverflowList/OverflowList.tsx`: a row that hides the items that don't fit
 * and draws an indicator for them. Its look is copied, since Astryx keeps it
 * private, and the fit follows `hooks/computeOverflow.ts`.
 *
 * Astryx draws every item twice, in the row and in a hidden copy it measures.
 * Here each item is drawn once, so a component in it keeps one instance and
 * its state while it is hidden. Each item sits in a box that reports its
 * width with Effect UI's `Size` mount. A hidden item stays in its box, out of
 * flow, invisible and `inert`.
 *
 * The first paint draws every item, clipped to the list, since a width is known
 * only once its box is mounted.
 *
 * The item last pressed or focused hides last, so one that grows with its value
 * stays under the hand that changed it, and its popup stays open; not with
 * `keepsUsedItems: false`, the port's own prop. Items used before it stay until
 * the width changes, so a press moves nothing. An item wider than the list
 * hides by its place, as each does in Astryx. When the items fit again while
 * the indicator has the focus, the first of them that comes back takes it.
 *
 * Left out: `child` on a hidden item, which is named by its `value`; the
 * height cap on a list whose `minVisibleItems` need more than `maxRows`.
 */

import { stack } from "@astryxdesign/core/Stack/stack.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import type * as Types from "effect/Types";
import * as Html from "effect/ui/html/Html";
import * as HtmlMount from "effect/ui/html/HtmlMount";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import { focusMoves } from "./focusMounts.ts";
import {
  cssSize,
  elementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";

// Copied from Astryx 0.7.35 `OverflowList/OverflowList.tsx`, but the item
// boxes, which Astryx draws only in its hidden copy.
const styles = stylex.create({
  container: {
    position: "relative",
    boxSizing: "border-box",
    overflow: "hidden",
    whiteSpace: "nowrap",
    minWidth: 0,
  },
  // In a flex row the list is as wide as its unfolded items, so it grows back
  // when room returns, and it gives up its width before its siblings do.
  inRow: {
    maxWidth: "100%",
    flexShrink: 1_000_000,
  },
  width: (width: string) => ({ width }),
  minWidth: (minWidth: string) => ({ minWidth }),
  containerMultiRow: {
    position: "relative",
    alignContent: "flex-start",
    overflow: "hidden",
    minWidth: 0,
  },
  fillParent: {
    width: "100%",
  },
  box: {
    display: "flex",
    alignItems: "center",
    flexShrink: 0,
  },
  boxMultiRow: {
    maxWidth: "100%",
  },
  hidden: {
    position: "absolute",
    visibility: "hidden",
    width: "max-content",
  },
});

const Options = Schema.Struct({
  gap: Schema.Literals([0, 0.5, 1, 1.5, 2, 3, 4, 5, 6, 8, 10]),
  minVisibleItems: Schema.Number,
  maxVisibleItems: Schema.optional(Schema.Number),
  maxRows: Schema.Number,
  collapseFrom: Schema.Literals(["start", "end"]),
  behavior: Schema.Literals(["observeSelf", "observeParent"]),
  values: Schema.Array(Schema.String),
  keepsUsedItems: Schema.Boolean,
  hasIndicator: Schema.Boolean,
});

const Room = Schema.Struct({
  available: Schema.Number,
  inlineInsets: Schema.Number,
  gap: Schema.Number,
  isInRow: Schema.Boolean,
});

const Fold = Schema.Struct({
  hidden: Schema.Array(Schema.String),
  /** The width it can shrink to, and the width it takes with room to spare. */
  folded: Schema.Number,
  unfolded: Schema.Number,
  isInRow: Schema.Boolean,
});

const OverflowListModel = Schema.Struct({
  room: Schema.NullOr(Room),
  widths: Schema.Record(Schema.String, Schema.Number),
  /** The indicator's widest for one set of items, so its label can't fold and unfold the list forever. */
  indicator: Schema.NullOr(
    Schema.Struct({
      widest: Schema.Number,
      values: Schema.Array(Schema.String),
    }),
  ),
  lastFold: Schema.NullOr(Fold),
  /** Items used since the width changed, latest first, and the last one before. */
  used: Schema.Array(Schema.String),
  isIndicatorFocused: Schema.Boolean,
  /** The item that takes the focus the indicator had. */
  refocused: Schema.NullOr(Schema.String),
});

const OverflowListMessage = UiSchema.TaggedEnum({
  MeasuredRoom: { room: Room },
  MeasuredItem: { value: Schema.String, width: Schema.Number },
  UsedItem: { value: Schema.String },
  MeasuredIndicator: { width: Schema.Number },
  MovedIndicatorFocus: { isFocused: Schema.Boolean },
  ChangedOptions: {},
});

const OverflowListEvents = UiSchema.TaggedEnum({
  /** The hidden items changed, in order; empty once every item fits again. */
  ChangedOverflow: { hidden: Schema.Array(Schema.String) },
});

const MeasureRoom = Mount.makeStream(
  "OverflowList.MeasureRoom",
  { args: { options: Options } },
  (list: HTMLElement, _args, changes) =>
    changes.pipe(
      Stream.switchMap(({ options }) => {
        const parent = list.parentElement ?? list;
        const isParent = options.behavior === "observeParent";
        return HtmlMount.size(isParent ? parent : list).pipe(
          Stream.map(({ width }) => {
            const style = getComputedStyle(list);
            const { display, flexDirection } = getComputedStyle(parent);
            const px = (value: string) => Number(value.slice(0, -2)) || 0;
            return {
              available: width,
              inlineInsets:
                px(style.paddingLeft) +
                px(style.paddingRight) +
                px(style.borderLeftWidth) +
                px(style.borderRightWidth),
              gap: px(style.columnGap),
              isInRow:
                !isParent &&
                display.endsWith("flex") &&
                flexDirection.startsWith("row"),
            };
          }),
        );
      }),
    ),
);

const CONTROL =
  ":is(input, button, select, textarea, a[href], [tabindex]):not(:disabled, [tabindex='-1'])";

/** Reports the item's width, and each use of a control in it as `null`. */
const MeasureItem = Mount.makeStream(
  "OverflowList.MeasureItem",
  { args: { takesFocus: Schema.Boolean } },
  (item: HTMLElement, _args, changes) =>
    Stream.mergeAll(
      [
        HtmlMount.size(item).pipe(Stream.map(({ width }) => width)),
        Stream.fromEventListener(item, "focusin").pipe(Stream.map(() => null)),
        // Safari doesn't focus a button it presses.
        Stream.fromEventListener(item, "pointerdown").pipe(
          Stream.map(() => null),
        ),
        changes.pipe(
          Stream.filter(({ takesFocus }) => takesFocus),
          Stream.tap(() =>
            Effect.sync(() => {
              item.querySelector<HTMLElement>(CONTROL)?.focus();
            }),
          ),
          Stream.map(() => null),
        ),
      ],
      { concurrency: "unbounded" },
    ),
);

/** Reports the indicator's width, again when the items change, and its focus. */
const MeasureIndicator = Mount.makeStream(
  "OverflowList.MeasureIndicator",
  { args: { values: Schema.Array(Schema.String) } },
  (indicator: HTMLElement, _args, changes) =>
    Stream.merge(
      changes.pipe(
        Stream.switchMap(() => HtmlMount.size(indicator)),
        Stream.map(({ width }) => width),
      ),
      focusMoves(indicator),
    ),
);

const spanOf = (widths: readonly number[], gap: number) =>
  Math.max(
    0,
    widths.reduce((sum, width) => sum + width + gap, -gap),
  );

/** Layout snaps a width to a fraction of a pixel. */
const SNAP = 0.05;

const fitCount = (
  widths: readonly number[],
  { available, gap }: typeof Room.Type,
  rows: number,
  reserve: number,
) => {
  const roomIn = (row: number) =>
    available + SNAP - (row === rows ? reserve : 0);
  let row = 1;
  let used = 0;
  for (const [index, width] of widths.entries()) {
    if (used > 0 && used + gap + width > roomIn(row)) {
      if (row === rows) return index;
      row += 1;
      used = 0;
    }
    if (used > 0) used += gap + width;
    else if (
      width > roomIn(row) &&
      (rows === 1 || (row === rows && reserve > 0))
    )
      return index;
    else used = width;
  }
  return widths.length;
};

const foldOf = (
  options: typeof Options.Type,
  model: typeof OverflowListModel.Type,
): typeof Fold.Type | undefined => {
  const { room } = model;
  const widestIndicator = model.indicator?.widest ?? null;
  if (room === null || (options.hasIndicator && widestIndicator === null))
    return undefined;
  const isFromStart = options.collapseFrom === "start";
  const placed = isFromStart ? options.values.toReversed() : options.values;
  if (placed.some((value) => model.widths[value] === undefined))
    return undefined;
  const { length } = placed;
  const least = Math.min(options.minVisibleItems, length);
  const most = Math.max(
    least,
    Math.min(options.maxVisibleItems ?? length, length),
  );
  const reserve = widestIndicator === null ? 0 : widestIndicator + room.gap;
  const foldIn = (values: readonly string[]) => {
    const widths = values.map((value) => model.widths[value] ?? 0);
    const fits = (reserved: number) =>
      fitCount(widths, room, options.maxRows, reserved);
    const count =
      most === length && fits(0) === length
        ? length
        : Math.max(least, Math.min(fits(reserve), most));
    const rowWidth = (shown: number) =>
      spanOf(
        [
          ...widths.slice(0, shown),
          ...(shown < length && widestIndicator !== null
            ? [widestIndicator]
            : []),
        ],
        room.gap,
      );
    const hidden = new Set(values.slice(count));
    return {
      hidden: options.values.filter((value) => hidden.has(value)),
      folded:
        Math.ceil(Math.min(rowWidth(least), rowWidth(most))) +
        room.inlineInsets,
      unfolded: rowWidth(most) + room.inlineInsets,
      isInRow: room.isInRow,
    };
  };
  const fold = foldIn(placed);
  if (!options.keepsUsedItems) return fold;
  const kept = model.used.filter(
    (value) =>
      placed.includes(value) &&
      fitCount([model.widths[value] ?? 0], room, 1, reserve) === 1,
  );
  return kept.some((value) => fold.hidden.includes(value))
    ? foldIn([...kept, ...placed.filter((value) => !kept.includes(value))])
    : fold;
};

/** The last fold, for the frame between a new item and its first width. */
const foldWhileMeasuring = (
  { values }: typeof Options.Type,
  { lastFold, widths }: typeof OverflowListModel.Type,
): typeof Fold.Type | undefined => {
  if (lastFold === null || lastFold.hidden.length === 0) return undefined;
  const isHidden = (value: string) =>
    lastFold.hidden.includes(value) || widths[value] === undefined;
  return { ...lastFold, hidden: values.filter(isHidden) };
};

const isSame = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((value, index) => value === b[index]);

const MeasuredList = Html.component({
  name: "AstryxOverflowList",
  props: Options,
  model: OverflowListModel,
  message: OverflowListMessage,
  events: OverflowListEvents,
  restore: false,
}).make({
  init: () => ({
    room: null,
    widths: {},
    indicator: null,
    lastFold: null,
    used: [],
    isIndicatorFocused: false,
    refocused: null,
  }),
  onPropsChange: () => OverflowListMessage.ChangedOptions(),
  update: ($, message) => {
    const { model } = $;
    const { values } = $.props;
    const next = OverflowListMessage.match(message, {
      ChangedOptions: () => model,
      MeasuredRoom: ({ room }) => ({
        ...model,
        room,
        used:
          room.available === model.room?.available
            ? model.used
            : model.used.slice(0, 1),
      }),
      UsedItem: ({ value }) => ({
        ...model,
        used: [value, ...model.used.filter((other) => other !== value)],
        refocused: null,
      }),
      MovedIndicatorFocus: ({ isFocused }) => ({
        ...model,
        isIndicatorFocused: isFocused,
      }),
      MeasuredItem: ({ value, width }) => ({
        ...model,
        widths: { ...model.widths, [value]: width },
      }),
      MeasuredIndicator: ({ width }) => ({
        ...model,
        indicator: {
          values,
          widest:
            model.indicator !== null && isSame(model.indicator.values, values)
              ? Math.max(model.indicator.widest, width)
              : width,
        },
      }),
    });
    const fold = foldOf($.props, next);
    if (fold === undefined) return $.set(next);
    const { hidden } = fold;
    const wasHidden = model.lastFold?.hidden ?? [];
    const folded = $.set({
      ...next,
      lastFold: fold,
      refocused:
        next.isIndicatorFocused && hidden.length === 0
          ? (wasHidden[0] ?? next.refocused)
          : next.refocused,
    });
    return isSame(hidden, wasHidden)
      ? folded
      : folded.emit(OverflowListEvents.ChangedOverflow({ hidden }));
  },
  parts: (p, model) => ({
    fold: foldOf(p.props, model) ?? foldWhileMeasuring(p.props, model),
    list: p.part("div", (b) =>
      b.onMount(
        MeasureRoom({ options: p.props }).pipe(
          Mount.map((room) => OverflowListMessage.MeasuredRoom({ room })),
        ),
      ),
    ),
    item: p.part("div", (b, value: string) =>
      b.onMount(
        MeasureItem({ takesFocus: model.refocused === value }).pipe(
          Mount.map((width) =>
            width === null
              ? OverflowListMessage.UsedItem({ value })
              : OverflowListMessage.MeasuredItem({ value, width }),
          ),
        ),
      ),
    ),
    indicator: p.part("div", (b) =>
      b.onMount(
        MeasureIndicator({ values: p.props.values }).pipe(
          Mount.map((moved) =>
            typeof moved === "number"
              ? OverflowListMessage.MeasuredIndicator({ width: moved })
              : OverflowListMessage.MovedIndicatorFocus({ isFocused: moved }),
          ),
        ),
      ),
    ),
  }),
});

/** One item: its content, under the `value` that names it. */
export interface OverflowListItem<M, R = never> {
  /** Names the item, once in a list, and keeps its state as the list changes. */
  readonly value: string;
  readonly content: View.Input<M, R>;
}

/** The props that draw the list, with Astryx's names and values. */
export interface OverflowListLookProps<M, R = never> {
  /** Between items, a step of the spacing scale; `2` by default. */
  readonly gap?: (typeof Options.Type)["gap"] | undefined;
  /** Shown even when they don't fit, `0` by default. */
  readonly minVisibleItems?: number | undefined;
  /** The most items to show, even when more fit; `minVisibleItems` wins. */
  readonly maxVisibleItems?: number | undefined;
  /** The rows items wrap over before the rest hide, `1` by default. */
  readonly maxRows?: number | undefined;
  /** The end that hides first, `end` by default. */
  readonly collapseFrom?: "start" | "end" | undefined;
  /**
   * Whose width the items fit: the list's own by default, or its parent's,
   * for a list as wide as its items.
   */
  readonly behavior?: "observeSelf" | "observeParent" | undefined;
  /** Whether the item last pressed or focused hides last; true by default. */
  readonly keepsUsedItems?: boolean | undefined;
  /**
   * Draws the indicator for the hidden items, given their values in order. It
   * is measured before any item hides, invisible and given every value.
   */
  readonly overflowRenderer?:
    | ((hidden: readonly string[]) => View.Input<M, R>)
    | undefined;
  /** StyleX styles merged after the list's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

/**
 * With `onEmit`, `ChangedOverflow` names the hidden items whenever they
 * change, for a menu the caller already draws. A list whose items fit from
 * the start sends nothing.
 */
export type OverflowListProps<M, R = never> = OverflowListLookProps<M, R> &
  Pick<
    View.Child.Options<never, typeof OverflowListEvents.Type, M>,
    "key" | "onEmit"
  >;

export const OverflowListOmittedProps = {
  children: {
    rule: "react-runtime",
    reason: "React elements; the items are the third argument.",
  },
  onOverflowChange: {
    rule: "kit-owns-it",
    reason: "The `ChangedOverflow` event.",
  },
} satisfies OmittedProps;

/** A row of `items` that hides the ones that don't fit behind an indicator. */
export const OverflowList = <M, R = never>(
  h: Html.H<M>,
  props: OverflowListProps<M, R>,
  items: readonly OverflowListItem<M, R>[],
): View.Child<M, Types.NoInfer<R>> => {
  const { gap = 2, maxRows = 1, behavior = "observeSelf" } = props;
  const { collapseFrom = "end", overflowRenderer } = props;
  const isMultiRow = maxRows > 1;
  const values = items.map(({ value }) => value);
  return MeasuredList(h, {
    key: props.key,
    props: {
      gap,
      minVisibleItems: props.minVisibleItems ?? 0,
      maxVisibleItems: props.maxVisibleItems,
      maxRows,
      collapseFrom,
      behavior,
      values,
      keepsUsedItems: props.keepsUsedItems ?? true,
      hasIndicator: overflowRenderer !== undefined,
    },
    onEmit: props.onEmit,
    view: ({ fold, list, item, indicator }) => {
      const hidden = fold?.hidden ?? [];
      const isFolded = hidden.length > 0;
      const sizes = isMultiRow ? undefined : fold;
      const box = (key: string, content: View.Input<M, R>, isHidden: boolean) =>
        withStyleX(elementOf(h, "div"), [
          styles.box,
          isMultiRow && styles.boxMultiRow,
          isHidden && styles.hidden,
        ])
          .key(key)
          .attr("inert", isHidden ? "" : undefined)
          .children(content);
      const indicatorBox =
        overflowRenderer !== undefined &&
        indicator(
          box(
            "indicator",
            overflowRenderer(isFolded ? hidden : values),
            !isFolded,
          ),
        );
      return withStyleX(
        withThemeProps(list(elementOf(h, "div")), "overflow-list", {}),
        [
          stack({
            direction: "horizontal",
            gap,
            wrap: isMultiRow ? "wrap" : "nowrap",
          }),
          isMultiRow ? styles.containerMultiRow : styles.container,
          sizes !== undefined && styles.minWidth(cssSize(sizes.folded)),
          sizes?.isInRow === true && [
            styles.inRow,
            styles.width(cssSize(sizes.unfolded)),
          ],
          behavior === "observeParent" && isFolded && styles.fillParent,
          props.xstyle,
        ],
      ).children(
        collapseFrom === "start" && indicatorBox,
        items.map(({ value, content }) =>
          item(box(`item-${value}`, content, hidden.includes(value)), value),
        ),
        collapseFrom === "end" && indicatorBox,
      );
    },
  });
};
