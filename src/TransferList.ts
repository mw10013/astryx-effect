// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `TransferList`: a selected and an available list of the same
 * options, with a button in each row that moves it to the other side. The look
 * is Astryx 0.7.35's `TransferList/TransferList.tsx`, whose styles are copied,
 * since Astryx keeps them private.
 *
 * The kit has no transfer list, so the port owns the search text, the focus
 * after a move and the news of it. The caller owns the value: it applies what
 * `Updated` brings, or refuses it by keeping the value it has. A move between
 * the sides is said only once the value shows it.
 *
 * With `props.reorderable`, the selected list is the kit's `SortableList`, as
 * the port `SortableList` draws it. A search pauses the reordering, since a row
 * would move past rows it hides.
 *
 * When a move takes the row whose button holds the focus, the focus goes to
 * the button now in its place, or else to the search field, or else to the
 * panel.
 *
 * A search matches a part of the label, description or group, in any case.
 *
 * While the list is disabled, the search field and the handles leave the tab
 * order, where Astryx's stay in it and a handle says why in a tooltip.
 */

import {
  borderVars,
  colorVars,
  focusVars,
  sizeVars,
  spacingVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Schema from "effect/Schema";
import type * as Types from "effect/Types";
import * as Command from "effect/ui/Command";
import type * as Component from "effect/ui/Component";
import * as Html from "effect/ui/html/Html";
import * as HtmlCommand from "effect/ui/html/HtmlCommand";
import * as KitSortableList from "effect/ui/kit/SortableList";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import { afterButtonLook } from "./Button.ts";
import { Icon } from "./Icon.ts";
import { IconButton } from "./IconButton.ts";
import {
  elementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { linkButton } from "./Link.ts";
import {
  listBox,
  listElement,
  type ListFrame,
  listHeader,
  listSettings,
} from "./List.ts";
import { ListItem } from "./ListItem.ts";
import { PLUS } from "./plusGlyph.ts";
import { reorderHandle } from "./reorderHandle.stylex.ts";
import {
  announceInEnglish,
  sortableFrame,
  type SortableLookProps,
  sortablePreview,
  type SortableRow,
  sortableRows,
  sortableStatus,
} from "./sortableRows.ts";
import { Text } from "./Text.ts";
import { TextInput } from "./TextInput.ts";
import { Tooltip } from "./Tooltip.ts";
import {
  found,
  movable,
  reordered,
  sameValues,
  searchText,
  TransferListNews,
  transferNewsInEnglish,
  transferPanels,
  type TransferSide,
} from "./transferMoves.ts";
import { VisuallyHidden } from "./VisuallyHidden.ts";

export { TransferListNews } from "./transferMoves.ts";

const NARROW = "@container (max-width: 40rem)";
const COARSE = "@media (pointer: coarse)";
const INSET = `var(--_item-inset-inline, ${spacingVars["--spacing-2"]})`;
const HANG_ROOM = `calc(${reorderHandle.grip} + 2 * ${reorderHandle.targetReach} - ${spacingVars["--spacing-2"]})`;
const START_ROOM = `calc(max(0px, calc(${reorderHandle.targetReach} - ${INSET})) + ${reorderHandle.grip} + ${spacingVars["--spacing-2"]})`;
const TOUCH_START_ROOM = `calc(max(0px, calc(${reorderHandle.touchReach} - ${INSET})) + ${reorderHandle.grip} + ${spacingVars["--spacing-2"]})`;
const PANEL_MIN = "var(--transfer-list-panel-min-block-size)";
const PANEL_MAX = "var(--transfer-list-panel-max-block-size)";

// Copied from Astryx 0.7.35 `TransferList/TransferList.tsx`.
const styles = stylex.create({
  hangRoomAtStart: {
    paddingInlineStart: {
      default: `calc(${spacingVars["--spacing-3"]} + ${HANG_ROOM})`,
      [COARSE]: `calc(${spacingVars["--spacing-3"]} + ${TOUCH_START_ROOM})`,
    },
  },
  hangRoomAtEnd: {
    paddingInlineEnd: {
      default: `calc(${spacingVars["--spacing-3"]} + ${HANG_ROOM})`,
      [COARSE]: spacingVars["--spacing-3"],
    },
  },
  clearsShownHandleAtStart: {
    paddingInlineStart: {
      default: `calc(${spacingVars["--spacing-3"]} + ${START_ROOM})`,
      [COARSE]: `calc(${spacingVars["--spacing-3"]} + ${TOUCH_START_ROOM})`,
    },
  },
  root: {
    display: "flex",
    flexDirection: "column",
    gap: 0,
    minWidth: 0,
    containerType: "inline-size",
    "--transfer-list-panel-min-block-size": "12rem",
    "--transfer-list-panel-max-block-size": "20rem",
  },
  heading: {
    display: "flex",
    flexDirection: "column",
    gap: spacingVars["--spacing-1"],
    paddingInline: spacingVars["--spacing-3"],
  },
  controls: {
    display: "flex",
    alignItems: "flex-end",
    gap: spacingVars["--spacing-2"],
    minWidth: 0,
    padding: spacingVars["--spacing-3"],
  },
  search: { flex: 1, minWidth: 0 },
  panels: {
    display: "grid",
    gridTemplateColumns: {
      default: "minmax(0, 1fr) minmax(0, 1fr)",
      [NARROW]: "minmax(0, 1fr)",
    },
    gap: 0,
    minWidth: 0,
  },
  panel: {
    display: "flex",
    flexDirection: "column",
    minWidth: 0,
    overflow: { default: "hidden", [NARROW]: "visible" },
    outlineOffset: {
      default: "0",
      ":focus-visible": `calc(-1 * ${focusVars["--focus-outline-width"]})`,
    },
  },
  panelDivider: {
    borderInlineStartWidth: {
      default: borderVars["--border-width"],
      [NARROW]: 0,
    },
    borderInlineStartStyle: "solid",
    borderInlineStartColor: colorVars["--color-border"],
    borderBlockStartWidth: {
      default: 0,
      [NARROW]: borderVars["--border-width"],
    },
    borderBlockStartStyle: "solid",
    borderBlockStartColor: colorVars["--color-border"],
  },
  panelHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacingVars["--spacing-2"],
    backgroundColor: {
      default: "transparent",
      [NARROW]: colorVars["--color-background-body"],
    },
    paddingBlock: spacingVars["--spacing-2"],
    paddingInline: spacingVars["--spacing-3"],
    borderBlockEndWidth: borderVars["--border-width"],
    borderBlockEndStyle: "solid",
    borderBlockEndColor: colorVars["--color-border"],
  },
  headerAction: {
    minBlockSize: sizeVars["--size-element-sm"],
  },
  panelBody: {
    minBlockSize: { default: PANEL_MIN, [NARROW]: 0 },
    maxBlockSize: { default: PANEL_MAX, [NARROW]: "none" },
    overflowY: { default: "auto", [NARROW]: "visible" },
    overscrollBehavior: { default: "contain", [NARROW]: "auto" },
    scrollbarGutter: { default: "stable", [NARROW]: "auto" },
    padding: 0,
  },
  groupHeading: {
    paddingBlock: spacingVars["--spacing-1"],
    paddingInline: spacingVars["--spacing-3"],
    marginBlockStart: {
      default: spacingVars["--spacing-1"],
      ":first-child": 0,
    },
  },
  disabledItem: {
    pointerEvents: "auto",
  },
  removeInDisabledRow: {
    opacity: 1,
  },
  item: {
    minWidth: 0,
    paddingInline: spacingVars["--spacing-3"],
  },
  empty: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    minBlockSize: { default: PANEL_MIN, [NARROW]: 0 },
    padding: spacingVars["--spacing-4"],
    textAlign: "center",
  },
});

export const TransferListEvents = UiSchema.TaggedEnum({
  /** The value the user asked for, in order; the caller applies or refuses it. */
  Updated: { value: Schema.Array(Schema.String) },
});
export type TransferListEvents = typeof TransferListEvents.Type;

const behaviorFields = {
  /** The selected options, each once, in order. */
  value: Schema.Array(Schema.String),
  /** Lets nothing act; the transfer buttons stay focusable. */
  disabled: Schema.optional(Schema.Boolean),
  /** A change is being saved: the buttons wait, without the disabled look. */
  busy: Schema.optional(Schema.Boolean),
  /** Gives each selected row a handle to drag it by. */
  reorderable: Schema.optional(Schema.Boolean),
};

export const TransferListBehaviorProps = Schema.Struct(behaviorFields);
export type TransferListBehaviorProps = typeof TransferListBehaviorProps.Type;

const Side = Schema.Literals(["selected", "available"]);

const TransferListMessage = UiSchema.TaggedEnum({
  Searched: { query: Schema.String, isCleared: Schema.Boolean },
  PressedTransfer: { value: Schema.String, side: Side },
  PressedAll: { side: Side },
  ReorderedSelected: { from: Schema.Number, to: Schema.Number },
  FocusedTransfer: { value: Schema.String, side: Side },
  BlurredTransfer: { value: Schema.String },
  ChangedValue: { previous: Schema.Array(Schema.String) },
  ShownAgain: {},
});

const Search = Html.ref("AstryxTransferListSearch", "input");
const Panel = Html.ref("AstryxTransferListPanel", "div");
const Transfer = Html.ref("AstryxTransferListTransfer", "button");

const focusOn = (ref: Parameters<typeof HtmlCommand.Focus.make>[0]["ref"]) =>
  HtmlCommand.Focus.make({ ref }).pipe(Command.asNoop);

const newsOf = (
  {
    moved,
    isAdd,
    label,
  }: {
    readonly moved: readonly string[];
    readonly isAdd: boolean;
    readonly label: string | null;
  },
  count: number,
): TransferListNews => {
  if (label === null) {
    const news = isAdd ? TransferListNews.AddedAll : TransferListNews.Cleared;
    return news({ count: moved.length });
  }
  const news = isAdd ? TransferListNews.Added : TransferListNews.Removed;
  return news({ label, count });
};

const initial = { query: "", pending: null, news: null, focused: null };

export const HeldTransferList = Html.component({
  name: "AstryxTransferList",
  props: Schema.Struct({
    ...behaviorFields,
    hasSearch: Schema.Boolean,
    /** Out of view in a closed popup, which opens with a new search. */
    isHidden: Schema.optional(Schema.Boolean),
    options: Schema.Array(
      Schema.Struct({
        value: Schema.String,
        label: Schema.String,
        group: Schema.optional(Schema.String),
        description: Schema.optional(Schema.String),
        isTransferDisabled: Schema.optional(Schema.Boolean),
      }),
    ),
  }),
  model: Schema.Struct({
    query: Schema.String,
    /** What the caller was asked for and has not answered. */
    pending: Schema.NullOr(
      Schema.Struct({
        moved: Schema.Array(Schema.String),
        isAdd: Schema.Boolean,
        /** Of one option, where Add all and Clear move several. */
        label: Schema.NullOr(Schema.String),
      }),
    ),
    news: Schema.NullOr(TransferListNews),
    focused: Schema.NullOr(Schema.Struct({ value: Schema.String, side: Side })),
  }),
  message: TransferListMessage,
  events: TransferListEvents,
  restore: false,
}).make({
  init: () => initial,
  onPropsChange: (props, previous) =>
    previous.isHidden === true && props.isHidden !== true
      ? TransferListMessage.ShownAgain()
      : sameValues(props.value, previous.value)
        ? undefined
        : TransferListMessage.ChangedValue({ previous: previous.value }),
  update: {
    ShownAgain: ($) => $.set(initial),
    Searched: ($, { query, isCleared }) => {
      const next = $.evolve({
        query,
        news: () =>
          searchText(query) === ""
            ? null
            : TransferListNews.Found({
                count: found($.props.options, query).length,
              }),
      });
      return isCleared ? next.run(focusOn(Search)) : next;
    },
    PressedTransfer: ($, { value: item, side }) => {
      const { options, value, disabled, busy } = $.props;
      const option = options.find((candidate) => candidate.value === item);
      const isAdd = side === "available";
      if (
        disabled === true ||
        busy === true ||
        option === undefined ||
        option.isTransferDisabled === true ||
        value.includes(item) === isAdd
      )
        return $.model;
      const next = isAdd
        ? [...value, item]
        : value.filter((candidate) => candidate !== item);
      return $.evolve({
        pending: () => ({
          moved: [item],
          isAdd,
          label: option.label,
        }),
      }).emit(TransferListEvents.Updated({ value: next }));
    },
    PressedAll: ($, { side }) => {
      const { options, value, disabled, busy } = $.props;
      if (disabled === true || busy === true) return $.model;
      const isAdd = side === "available";
      const moving = new Set(
        options
          .filter(
            (option) =>
              option.isTransferDisabled !== true &&
              value.includes(option.value) !== isAdd,
          )
          .map((option) => option.value),
      );
      if (moving.size === 0) return $.model;
      return $.evolve({
        pending: () => ({
          moved: [...moving],
          isAdd,
          label: null,
        }),
      }).emit(
        TransferListEvents.Updated({
          value: isAdd
            ? [...value, ...moving]
            : value.filter((item) => !moving.has(item)),
        }),
      );
    },
    ReorderedSelected: ($, { from, to }) => {
      const { options, value, disabled, busy } = $.props;
      if (disabled === true || busy === true) return $.model;
      const shown = transferPanels(options, value, "").selected.map(
        (option) => option.value,
      );
      return $.emit(
        TransferListEvents.Updated({
          value: reordered(value, shown, from, to),
        }),
      );
    },
    FocusedTransfer: ($, focused) =>
      $.evolve({
        focused: () => ({ value: focused.value, side: focused.side }),
      }),
    BlurredTransfer: ($, { value }) =>
      $.evolve({
        focused: (focused) => (focused?.value === value ? null : focused),
      }),
    ChangedValue: ($, { previous }) => {
      const { options, value, hasSearch, isHidden } = $.props;
      const { query, pending, focused } = $.model;
      const isDone =
        pending?.moved.every(
          (item) => value.includes(item) === pending.isAdd,
        ) === true;
      const next = $.evolve({
        pending: null,
        news: (news) => (isDone ? newsOf(pending, value.length) : news),
      });
      if (focused === null || isHidden === true) return next;
      const { side } = focused;
      const before = movable(transferPanels(options, previous, query), side);
      const after = movable(transferPanels(options, value, query), side);
      const isFocused = (option: { readonly value: string }) =>
        option.value === focused.value;
      if (after.some(isFocused)) return next;
      const target =
        after[Math.min(before.findIndex(isFocused), after.length - 1)];
      return next.run(
        focusOn(
          target === undefined
            ? hasSearch
              ? Search
              : Panel.at(side)
            : Transfer.at(target.value),
        ),
      );
    },
  },
  parts: (p, model) => {
    const { options, value, disabled, busy, reorderable } = p.props;
    const { query, news } = model;
    const panels = transferPanels(options, value, query);
    const isOrdering = reorderable === true && searchText(query) === "";
    const canAct = (side: TransferSide, item?: string) =>
      disabled !== true &&
      movable(transferPanels(options, value, ""), side).some(
        (option) => item === undefined || option.value === item,
      );
    const waits = (canMove: boolean) =>
      ({
        "aria-disabled": canMove && busy !== true ? undefined : "true",
        "aria-busy": canMove && busy === true ? "true" : undefined,
      }) as const;
    return p.child(KitSortableList.SortableList, {
      props: {
        items: isOrdering ? panels.selected.map((option) => option.value) : [],
        disabled: disabled === true || busy === true,
      },
      onEmit: ({ from, to }) =>
        TransferListMessage.ReorderedSelected({ from, to }),
      parts: (sortable) => ({
        sortable,
        isOrdering,
        panels,
        query,
        news,
        canAct,
        id: (name: string) => p.id(name),
        search: p.part("input", (b) =>
          b.ref(Search).on("input", (event) =>
            TransferListMessage.Searched({
              query: event.value,
              isCleared: false,
            }),
          ),
        ),
        clearSearch: p.part("button", (b) =>
          b
            .attr("type", "button")
            .on(
              "click",
              TransferListMessage.Searched({ query: "", isCleared: true }),
            ),
        ),
        panel: p.part("div", (b, side: TransferSide) =>
          b.attr("role", "group").attr("tabindex", "-1").ref(Panel.at(side)),
        ),
        transfer: p.part("button", (b, item: string, side: TransferSide) =>
          b
            .attr("type", "button")
            .forward(afterButtonLook(waits(canAct(side, item))))
            .ref(Transfer.at(item))
            .on(
              "focus",
              TransferListMessage.FocusedTransfer({ value: item, side }),
            )
            .on("blur", TransferListMessage.BlurredTransfer({ value: item }))
            .on(
              "click",
              TransferListMessage.PressedTransfer({ value: item, side }),
            ),
        ),
        all: p.part("button", (b, side: TransferSide) =>
          b
            .attr("type", "button")
            .forward(afterButtonLook(waits(canAct(side))))
            .on("click", TransferListMessage.PressedAll({ side })),
        ),
      }),
    });
  },
});

export type TransferListParts = Component.Headless.Parts<
  typeof HeldTransferList
>;

export interface TransferListOption {
  /** Unique in `options`; what the value holds. */
  readonly value: string;
  /** Names the row and its buttons. */
  readonly label: string;
  /** Read by the search, and not drawn. */
  readonly description?: string | undefined;
  /** The heading the option sits under while it is available. */
  readonly group?: string | undefined;
  /** Keeps the option on its side. */
  readonly isTransferDisabled?: boolean | undefined;
  /** Why it stays, in a tooltip on its button; not shown while the list is disabled. */
  readonly disabledMessage?: string | undefined;
}

/** The props that draw the list, with Astryx's names and values. */
export interface TransferListLookProps<M, R = never> extends Omit<
  SortableLookProps,
  "handleLabel"
> {
  /** Names the whole control. */
  readonly label: string;
  /** Hides the label from view and keeps the name. */
  readonly isLabelHidden?: boolean | undefined;
  /** Help below the label. */
  readonly description?: string | undefined;
  /** Every option, on either side. */
  readonly options: readonly TransferListOption[];
  /** "Selected" by default. */
  readonly selectedLabel?: string | undefined;
  /** "Available" by default. */
  readonly availableLabel?: string | undefined;
  /** One search field over both sides. */
  readonly hasSearch?: boolean | undefined;
  /** The field's name; `Search <label>` by default. */
  readonly searchLabel?: string | undefined;
  /** "Search…" by default. */
  readonly searchPlaceholder?: string | undefined;
  /** A button that adds every available option that can move, also those a search hides. */
  readonly hasSelectAll?: boolean | undefined;
  /** A button that removes every selected option that can move, also those a search hides. */
  readonly hasClear?: boolean | undefined;
  /** Draws a row's content in place of its label. */
  readonly renderOption?:
    | ((option: TransferListOption) => View.Input<M, R>)
    | undefined;
  readonly selectedEmptyText?: string | undefined;
  readonly availableEmptyText?: string | undefined;
  /** Shown on a side where a search matches nothing; "No results" by default. */
  readonly emptySearchText?: View.Input<M, R> | undefined;
  /** The sentence a screen reader hears; English by default. */
  readonly announce?: ((news: TransferListNews) => string) | undefined;
  /** StyleX styles merged after the root's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export type TransferListProps<M, R = never> = TransferListLookProps<M, R> &
  View.Child.Options<TransferListBehaviorProps, TransferListEvents, M>;

export const TransferListOmittedProps = {
  value: { rule: "kit-owns-it", reason: "`props.value`." },
  onChange: { rule: "kit-owns-it", reason: "The `Updated` event." },
  isDisabled: { rule: "kit-owns-it", reason: "`props.disabled`." },
  reorderable: {
    rule: "kit-owns-it",
    reason:
      "`props.reorderable`, with the handle's look in `handlePlacement` and `handleRevealBehavior`. A move emits `Updated`. The kit's `SortableList` can't hold single rows in place, so there is no `isReorderable`.",
  },
} satisfies OmittedProps;

const FRAME: ListFrame = { density: "compact" };

const transferButton = <M>(
  h: Html.H<M>,
  option: TransferListOption,
  side: TransferSide,
  xstyle?: stylex.StyleXStyles,
) => ({
  label: `${side === "available" ? "Add" : "Remove"} ${option.label}`,
  icon: Icon(h, { icon: side === "available" ? PLUS : "close", size: "sm" }),
  size: "sm" as const,
  variant: "ghost" as const,
  xstyle,
});

export const transferOptions = (options: readonly TransferListOption[]) =>
  options.map(({ value, label, group, description, isTransferDisabled }) => ({
    value,
    label,
    group,
    description,
    isTransferDisabled,
  }));

export const drawTransferList = <M, R>(
  h: Html.H<M>,
  list: TransferListParts,
  look: TransferListLookProps<M, R>,
  props: TransferListBehaviorProps,
) => {
  const { sortable, panels, isOrdering } = list;
  const isDisabled = props.disabled === true;
  const selectedLabel = look.selectedLabel ?? "Selected";
  const availableLabel = look.availableLabel ?? "Available";
  const emptySearchText = look.emptySearchText ?? "No results";
  const isSearching = searchText(list.query) !== "";
  const byValue = new Map(look.options.map((option) => [option.value, option]));
  const isAdaptive = look.handleRevealBehavior === "adaptive";
  const isAtStart = look.handlePlacement === "start";
  const hangRoom = isAtStart ? styles.hangRoomAtStart : styles.hangRoomAtEnd;
  const reservedHandleRoom =
    props.reorderable === true &&
    (isAdaptive ? hangRoom : isAtStart && styles.clearsShownHandleAtStart);

  const transfer = (option: TransferListOption, side: TransferSide) => {
    const element = list.transfer(elementOf(h, "button"), option.value, side);
    const button = transferButton(
      h,
      option,
      side,
      isDisabled && side === "selected"
        ? styles.removeInDisabledRow
        : undefined,
    );
    if (list.canAct(side, option.value))
      return IconButton(h, { ...button, element });
    return Tooltip(h, {
      key: `transfer-${option.value}`,
      content:
        (isDisabled ? undefined : option.disabledMessage) ??
        `${option.label} cannot be moved`,
      touchTrigger: "tap",
      view: ({ trigger }) =>
        IconButton(h, { ...button, element, tooltip: trigger }),
    });
  };
  const themed = (option: TransferListOption, side: TransferSide) => ({
    side,
    state:
      isDisabled || option.isTransferDisabled === true ? "disabled" : "enabled",
    reorder: side === "selected" && isOrdering ? "movable" : undefined,
  });
  const labelOf = (option: TransferListOption) =>
    look.renderOption?.(option) ?? option.label;

  const listOf = (side: TransferSide, label: string, frame = FRAME) => {
    const { header, labelledBy } = listHeader(h, {
      key: list.id(`${side}-list`),
      header: VisuallyHidden(h).children(label),
    });
    return {
      box: listBox(h, FRAME, { hasHeader: true }),
      header,
      element: listElement(h, frame, {
        isBoxed: true,
      }).attr("aria-labelledby", labelledBy),
    };
  };

  const selected = panels.selected.flatMap(
    ({ value }) => byValue.get(value) ?? [],
  );
  const drawSelected = () => {
    const { box, header, element } = listOf(
      "selected",
      selectedLabel,
      isOrdering ? sortableFrame(FRAME, look) : FRAME,
    );
    if (!isOrdering) {
      return box.children(
        header,
        element.children(
          selected.map((option) =>
            withThemeProps(
              ListItem<M, R>(
                h,
                {
                  label: labelOf(option),
                  endContent: transfer(option, "selected"),
                  isDisabled,
                  xstyle: [
                    styles.item,
                    reservedHandleRoom,
                    isDisabled && styles.disabledItem,
                  ],
                },
                listSettings(FRAME),
              ).key(option.value),
              "transfer-list-item",
              themed(option, "selected"),
            ),
          ),
        ),
      );
    }
    const rows = selected.map((option): SortableRow<M, R> => ({
      id: option.value,
      name: option.label,
      label: labelOf(option),
      endContent: transfer(option, "selected"),
      isDisabled,
      xstyle: [styles.item, isDisabled && styles.disabledItem],
    }));
    const { announcement } = sortable;
    return box.children(
      header,
      sortable.list(element).children(
        sortableRows(h, sortable, FRAME, look, rows).map((row, index) => {
          const option = selected[index];
          return option === undefined
            ? row
            : withThemeProps(
                row,
                "transfer-list-item",
                themed(option, "selected"),
              );
        }),
      ),
      sortablePreview(
        h,
        sortable,
        FRAME,
        look,
        rows.map((row) => ({
          ...row,
          // The copy's button is not the row's own, which moves the option.
          endContent: IconButton(
            h,
            transferButton(
              h,
              { value: row.id, label: row.name ?? row.id },
              "selected",
            ),
          ),
        })),
        sortable.moving?.id,
      ),
      sortableStatus(
        h,
        sortable,
        announcement &&
          announceInEnglish(
            announcement,
            byValue.get(announcement.id)?.label ?? announcement.id,
          ),
      ),
    );
  };

  const drawAvailable = () => {
    const { box, header, element } = listOf("available", availableLabel);
    const { available } = panels;
    return box.children(
      header,
      element.children(
        available.flatMap(({ heading, options }) => [
          (heading !== undefined || available.length > 1) &&
            withStyleX(elementOf(h, "li"), styles.groupHeading)
              .key(`group:${heading ?? ""}`)
              .attr("role", "presentation")
              .children(
                Text(h, {
                  type: "body",
                  weight: "bold",
                  color: "primary",
                }).children(heading ?? "Other"),
              ),
          ...options.map(({ value }) => {
            const option = byValue.get(value) ?? { value, label: value };
            return withThemeProps(
              ListItem<M, R>(
                h,
                {
                  label: labelOf(option),
                  endContent: transfer(option, "available"),
                  xstyle: styles.item,
                },
                listSettings(FRAME),
              ).key(`option:${value}`),
              "transfer-list-item",
              themed(option, "available"),
            );
          }),
        ]),
      ),
    );
  };

  const panel = (
    side: TransferSide,
    label: string,
    action: string | undefined,
    content: View.Input<M, R>,
  ) => {
    const headingId = list.id(`${side}-heading`);
    return list
      .panel(
        withStyleX(
          withThemeProps(elementOf(h, "div"), "transfer-list-panel", { side }),
          [
            focusOutlineStyles.focusVisible,
            styles.panel,
            side === "available" && styles.panelDivider,
          ],
        ),
        side,
      )
      .attr("aria-labelledby", headingId)
      .children(
        withStyleX(elementOf(h, "div"), [
          styles.panelHeader,
          side === "selected" && reservedHandleRoom,
        ]).children(
          Text(h, { type: "label", color: "secondary" })
            .id(headingId)
            .children(label),
          action !== undefined &&
            linkButton(
              h,
              list.all(elementOf(h, "button"), side),
              { isDisabled: !list.canAct(side), xstyle: styles.headerAction },
              action,
            ),
        ),
        withStyleX(elementOf(h, "div"), styles.panelBody).children(content),
      );
  };
  const empty = (text: View.Input<M, R>) =>
    withStyleX(elementOf(h, "div"), styles.empty).children(
      Text(h, { type: "supporting", color: "secondary" }).children(
        isSearching ? emptySearchText : text,
      ),
    );

  const labelId = list.id("label");
  const descriptionId = list.id("description");
  const news =
    list.news !== null &&
    (look.announce?.(list.news) ??
      (list.news._tag === "Found" &&
      list.news.count === 0 &&
      typeof emptySearchText === "string"
        ? emptySearchText
        : transferNewsInEnglish(list.news)));
  return withStyleX(withThemeProps(elementOf(h, "div"), "transfer-list", {}), [
    styles.root,
    look.xstyle,
  ])
    .attr("role", "group")
    .attr("aria-labelledby", labelId)
    .attr(
      "aria-describedby",
      look.description === undefined ? undefined : descriptionId,
    )
    .children(
      withStyleX(elementOf(h, "div"), styles.heading).children(
        look.isLabelHidden === true
          ? VisuallyHidden(h).id(labelId).children(look.label)
          : Text(h, { type: "label", display: "block" })
              .id(labelId)
              .children(look.label),
        look.description !== undefined &&
          Text(h, { type: "supporting", display: "block" })
            .id(descriptionId)
            .children(look.description),
      ),
      look.hasSearch === true &&
        withStyleX(elementOf(h, "div"), styles.controls).children(
          TextInput(h, {
            key: "search",
            label: look.searchLabel ?? `Search ${look.label}`,
            isLabelHidden: true,
            placeholder: look.searchPlaceholder ?? "Search…",
            startIcon: "search",
            hasClear: true,
            width: "100%",
            controlXstyle: styles.search,
            element: list.search(h.input).attr("role", "searchbox"),
            clearElement: list.clearSearch(elementOf(h, "button")),
            props: { value: list.query, disabled: isDisabled },
          }),
        ),
      withStyleX(elementOf(h, "div"), styles.panels).children(
        panel(
          "selected",
          selectedLabel,
          look.hasClear === true ? "Clear" : undefined,
          selected.length > 0
            ? drawSelected()
            : empty(look.selectedEmptyText ?? "No selected options"),
        ),
        panel(
          "available",
          availableLabel,
          look.hasSelectAll === true ? "Add all" : undefined,
          panels.available.length > 0
            ? drawAvailable()
            : empty(look.availableEmptyText ?? "No available options"),
        ),
      ),
      VisuallyHidden(h, { as: "div" }).attr("role", "status").children(news),
    );
};

/** A selected and an available list, between which the user moves options. */
export const TransferList = <M, R = never>(
  h: Html.H<M>,
  props: TransferListProps<M, R>,
): View.Child<M, Types.NoInfer<R>> =>
  HeldTransferList(h, {
    key: props.key,
    props: {
      ...props.props,
      hasSearch: props.hasSearch === true,
      options: transferOptions(props.options),
    },
    onEmit: props.onEmit,
    view: (list) => drawTransferList(h, list, props, props.props),
  });
