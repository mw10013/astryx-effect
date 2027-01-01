// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `ListInput`: a field for a list of records, such as guests or
 * emergency contacts, each a row of the caller's own fields with a Remove
 * button, above an Add button. The look is Astryx 0.7.35's
 * `ListInput/ListInput.tsx`, whose styles are copied, since Astryx keeps them
 * private.
 *
 * The caller owns the records. `renderInput` draws a record's fields with the
 * caller's own messages, so an edit never passes through the list. `Added`,
 * `Removed` and `Reordered` ask for a change, and the caller applies or refuses
 * it. Once `value` shows an added or removed record, the list says so and moves
 * the focus: to the new record's first field, or to the Remove button now in
 * the removed one's place, or else to Add. Focus the user has moved meanwhile
 * stays put.
 *
 * `Removed` names its record. `Added` can't, since the caller makes the record,
 * so a record after all the old ones is its answer. A request the caller has
 * not answered when the focus leaves the list is dropped.
 *
 * A pointer that presses Add finds it in the same place afterwards: the page
 * scrolls by what the new record takes.
 *
 * With `props.reorderable`, the records are the rows of the kit's
 * `SortableList`. The record itself follows the pointer, since a copy would
 * draw its fields twice.
 *
 * A field's message shows below it, where Astryx's shows in a tooltip (#146),
 * so the record's controls line up with the fields' boxes, not their ends.
 *
 * Left out: `animatedLayout`, the glide of the records after a change; and in
 * a `FormLayout` with `horizontal-labels`, fields that keep their labels above
 * them.
 */

import type { ColumnWidth } from "@astryxdesign/core/Table/utils";
import {
  colorVars,
  fontWeightVars,
  sizeVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import type * as Types from "effect/Types";
import * as Command from "effect/ui/Command";
import * as Component from "effect/ui/Component";
import * as Html from "effect/ui/html/Html";
import * as HtmlCommand from "effect/ui/html/HtmlCommand";
import * as KitSortableList from "effect/ui/kit/SortableList";
import * as Mount from "effect/ui/Mount";
import * as Renderer from "effect/ui/Renderer";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import { afterButtonLook, Button } from "./Button.ts";
import { containerReveal, revealedContent } from "./containerReveal.ts";
import { EmptyState } from "./EmptyState.ts";
import {
  type FieldLookProps,
  type FieldStatusType,
  TextField,
} from "./fieldParts.ts";
import { FieldStatus } from "./FieldStatus.ts";
import { TrackLeaving } from "./focusMounts.ts";
import { Icon } from "./Icon.ts";
import { IconButton } from "./IconButton.ts";
import {
  elementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import {
  firstFieldOf,
  isFocusFree,
  isInSight,
  keepAt,
  RECORD_HANDLE_ATTR,
} from "./listInputDom.ts";
import { reorderHandle } from "./reorderHandle.stylex.ts";
import {
  announceInEnglish,
  handleButton,
  type SortableHandlePlacement,
  type SortableHandleRevealBehavior,
  sortableRowStyle,
  sortableStatus,
} from "./sortableRows.ts";
import { Tooltip } from "./Tooltip.ts";
import { VisuallyHidden } from "./VisuallyHidden.ts";

export { pixel, proportional } from "@astryxdesign/core/Table/utils";

const NARROW = "@container list-input (max-width: 640px)";
const COARSE = "@media (pointer: coarse)";
const GRIP = reorderHandle.grip;
const TARGET_REACH = reorderHandle.targetReach;
const HANDLE_ROOM = `calc(${GRIP} + ${TARGET_REACH})`;
const TOUCH_HANDLE_ROOM = `calc(${GRIP} + ${reorderHandle.touchReach})`;
const TOUCH_HANDLE_CENTER = `calc(${reorderHandle.touchReach} / 2)`;
const START_PADDING = "var(--container-padding-inline-start, 0px)";
const TOUCH_START_REACH = `min(${TOUCH_HANDLE_CENTER}, ${START_PADDING})`;
const HANG_ROOM = `calc(${GRIP} + 2 * ${TARGET_REACH})`;
const HANG_REACH = `min(${HANG_ROOM}, ${START_PADDING})`;
const PAST_HANDLE = `calc(${HANDLE_ROOM} + ${spacingVars["--spacing-1"]})`;
const TOUCH_START_HANDLE_TRACK = `max(${TOUCH_HANDLE_ROOM}, calc(${TOUCH_HANDLE_ROOM} + ${TOUCH_HANDLE_CENTER} - ${spacingVars["--spacing-1"]}))`;
const PAST_TOUCH_HANDLE = `calc(${TOUCH_START_HANDLE_TRACK} + ${spacingVars["--spacing-1"]})`;
const BEFORE = ':is([data-drop-position="before"])';
const AFTER = ':is([data-drop-position="after"])';
const LINE_IN_GAP = `calc((${spacingVars["--spacing-2"]} + 2px) / -2)`;
const LINE_IN_NARROW_GAP = `calc((${spacingVars["--spacing-8"]} + 2px) / -2)`;

// Copied from Astryx 0.7.35 `ListInput/ListInput.tsx`, except where noted.
const styles = stylex.create({
  group: {
    display: "flex",
    flexDirection: "column",
    minWidth: 0,
    overflowAnchor: "none",
    width: "100%",
    containerType: "inline-size",
    containerName: "list-input",
  },
  groupWithHangingHandles: {
    marginInlineStart: {
      default: `calc(-1 * ${HANG_REACH})`,
      [COARSE]: `calc(-1 * ${TOUCH_START_REACH})`,
    },
    paddingInlineStart: { default: HANG_ROOM, [COARSE]: TOUCH_HANDLE_CENTER },
    width: {
      default: `calc(100% + ${HANG_REACH})`,
      [COARSE]: `calc(100% + ${TOUCH_START_REACH})`,
    },
  },
  groupWithShownStartHandles: {
    marginInlineStart: {
      default: null,
      [COARSE]: `calc(-1 * ${TOUCH_START_REACH})`,
    },
    paddingInlineStart: { default: null, [COARSE]: TOUCH_HANDLE_CENTER },
    width: { default: null, [COARSE]: `calc(100% + ${TOUCH_START_REACH})` },
  },
  list: {
    display: "flex",
    flexDirection: "column",
    gap: {
      default: spacingVars["--spacing-2"],
      [NARROW]: spacingVars["--spacing-8"],
    },
    listStyleType: "none",
    margin: 0,
    padding: 0,
  },
  item: {
    display: "flex",
    flexDirection: "column",
    minWidth: 0,
    position: "relative",
  },
  // Not Astryx's: the record is its own drag preview, and draws the line.
  movable: {
    translate: "var(--sortable-drag-x, 0px) var(--sortable-drag-y, 0px)",
    zIndex: { default: null, ":is([data-dragging])": 1 },
    "::after": {
      top: {
        default: null,
        [BEFORE]: { default: LINE_IN_GAP, [NARROW]: LINE_IN_NARROW_GAP },
      },
      bottom: {
        default: null,
        [AFTER]: { default: LINE_IN_GAP, [NARROW]: LINE_IN_NARROW_GAP },
      },
    },
  },
  // Not Astryx's `end` and `center`, here and below: a message below a field
  // must not move the controls.
  row: {
    display: "grid",
    alignItems: "start",
    columnGap: spacingVars["--spacing-1"],
    rowGap: { default: 0, [NARROW]: spacingVars["--spacing-2"] },
    minWidth: 0,
    "--_item-inset-inline": "0px",
  },
  rowWithRemove: {
    gridTemplateColumns: `minmax(0, 1fr) ${sizeVars["--size-element-md"]}`,
  },
  rowWithRemoveAndHandle: {
    gridTemplateColumns: {
      default: `minmax(0, 1fr) calc(${sizeVars["--size-element-md"]} + ${spacingVars["--spacing-1"]} + ${HANDLE_ROOM})`,
      [COARSE]: `minmax(0, 1fr) calc(${sizeVars["--size-element-md"]} + ${spacingVars["--spacing-1"]} + ${TOUCH_HANDLE_ROOM})`,
    },
  },
  handleControls: {
    display: "grid",
    gridTemplateColumns: {
      default: "0px minmax(0, 1fr)",
      [COARSE]: `${TOUCH_START_HANDLE_TRACK} minmax(0, 1fr)`,
    },
    alignItems: "start",
    columnGap: { default: 0, [COARSE]: spacingVars["--spacing-1"] },
    "--_item-inset-inline": { default: null, [COARSE]: TOUCH_HANDLE_CENTER },
  },
  shownHandleControls: {
    display: "grid",
    gridTemplateColumns: {
      default: `${HANDLE_ROOM} minmax(0, 1fr)`,
      [COARSE]: `${TOUCH_START_HANDLE_TRACK} minmax(0, 1fr)`,
    },
    alignItems: "start",
    columnGap: spacingVars["--spacing-1"],
    "--_item-inset-inline": { default: null, [COARSE]: TOUCH_HANDLE_CENTER },
  },
  // Not Astryx's: centers the handle on the field's box, not on its message.
  handleBox: {
    display: "flex",
    alignItems: "center",
    minHeight: sizeVars["--size-element-md"],
  },
  afterHandle: {
    paddingInlineStart: { default: 0, [COARSE]: PAST_TOUCH_HANDLE },
  },
  afterShownHandle: {
    paddingInlineStart: { default: PAST_HANDLE, [COARSE]: PAST_TOUCH_HANDLE },
  },
  statusAfterHandle: {
    marginInlineStart: { default: 0, [COARSE]: PAST_TOUCH_HANDLE },
  },
  statusAfterShownHandle: {
    marginInlineStart: { default: PAST_HANDLE, [COARSE]: PAST_TOUCH_HANDLE },
  },
  stackedAfterHandle: {
    paddingInlineStart: {
      default: 0,
      [NARROW]: { default: 0, [COARSE]: PAST_TOUCH_HANDLE },
    },
  },
  stackedAfterShownHandle: {
    paddingInlineStart: {
      default: 0,
      [NARROW]: { default: PAST_HANDLE, [COARSE]: PAST_TOUCH_HANDLE },
    },
  },
  fields: {
    display: { default: "grid", [NARROW]: "contents" },
    alignItems: "start",
    gap: {
      default: spacingVars["--spacing-1"],
      [NARROW]: spacingVars["--spacing-2"],
    },
    minWidth: 0,
  },
  fieldTracks: (tracks: string) => ({
    gridTemplateColumns: { default: tracks, [NARROW]: "minmax(0, 1fr)" },
  }),
  fieldCell: {
    gridColumn: { default: "auto", [NARROW]: "1" },
  },
  beforeControls: { gridColumn: "1 / -2" },
  itemStatus: {
    gridRow: { default: "2", [NARROW]: "auto" },
    marginBlockStart: { default: spacingVars["--spacing-1"], [NARROW]: 0 },
    minWidth: 0,
  },
  actionRow: {
    display: "grid",
    alignItems: "center",
    columnGap: spacingVars["--spacing-1"],
    marginBlockStart: spacingVars["--spacing-2"],
  },
  columnLabel: {
    display: "block",
    marginBlockEnd: {
      default: spacingVars["--spacing-0-5"],
      [NARROW]: spacingVars["--spacing-1"],
    },
    color: colorVars["--color-text-primary"],
    fontSize: typeScaleVars["--text-label-size"],
    lineHeight: typeScaleVars["--text-label-leading"],
    fontWeight: fontWeightVars["--font-weight-medium"],
  },
  repeatedColumnLabel: {
    display: { default: "none", [NARROW]: "block" },
  },
  cellContent: { minWidth: 0 },
  controlCell: {
    gridColumn: { default: "auto", [NARROW]: "2" },
    gridRow: { default: "auto", [NARROW]: "1" },
  },
  controls: {
    display: "flex",
    alignItems: "center",
    justifyContent: "flex-start",
    columnGap: spacingVars["--spacing-1"],
    minHeight: sizeVars["--size-element-md"],
  },
  // Not Astryx's: its button's touch band reaches past the list's end and lets
  // the page pan sideways, so cap it at the container's padding.
  atListEnd: {
    "--_hit-room-inline-end":
      "min(22px, var(--container-padding-inline-end, 0px))",
  },
  emptyItem: { width: "100%" },
});

const trackOf = (width: ColumnWidth | undefined) =>
  width?.type === "pixel"
    ? `${String(width.value)}px`
    : `minmax(${String(width?.minWidth ?? 140)}px, ${String(width?.value ?? 1)}fr)`;

export const ListInputEvents = UiSchema.TaggedEnum({
  /** The user pressed Add; the caller puts a record last, or refuses. */
  Added: {},
  /** The user pressed a record's Remove. */
  Removed: { key: Schema.String, index: Schema.Number },
  /** The kit's `SortableList` move: take from `from`, put at `to`. */
  Reordered: { from: Schema.Number, to: Schema.Number },
});
export type ListInputEvents = typeof ListInputEvents.Type;

const behaviorFields = {
  /** Lets no field or button act; `renderInput` is told to disable its field. */
  disabled: Schema.optional(Schema.Boolean),
  /** Draws the list's `error`. */
  invalid: Schema.optional(Schema.Boolean),
  /** Gives each record a handle to drag it by. */
  reorderable: Schema.optional(Schema.Boolean),
};

export const ListInputBehaviorProps = Schema.Struct(behaviorFields);
export type ListInputBehaviorProps = typeof ListInputBehaviorProps.Type;

const News = Schema.Struct({
  changes: Schema.Array(
    Schema.Struct({
      kind: Schema.Literals(["Added", "Removed"]),
      position: Schema.Number,
    }),
  ),
  /** Tells two alike apart, so a screen reader hears the second. */
  id: Schema.Number,
});

const ListInputMessage = UiSchema.TaggedEnum({
  PressedDownAdd: {},
  MeasuredAdd: { top: Schema.NullOr(Schema.Number) },
  PressedAdd: { isPointer: Schema.Boolean },
  StoppedKeepingAdd: {},
  PressedRemove: { key: Schema.String },
  ReorderedRecords: { from: Schema.Number, to: Schema.Number },
  ChangedKeys: { previous: Schema.Array(Schema.String) },
  LeftList: {},
});

const Add = Html.ref("AstryxListInputAdd", "button");
const Remove = Html.ref("AstryxListInputRemove", "button");
const Fields = Html.ref("AstryxListInputFields", "div");

const elementAt = (ref: typeof Renderer.Ref.Type) =>
  Renderer.Refs.use((refs) => refs.lookup(ref)).pipe(
    Effect.map(Option.filter((element) => element instanceof HTMLElement)),
  );

const ShowAdded = Command.make(
  "AstryxListInput.ShowAdded",
  {
    args: {
      record: Renderer.Ref,
      add: Renderer.Ref,
      /** Where a pointer pressed Add, for it to stay there. */
      addTop: Schema.NullOr(Schema.Number),
    },
  },
  Effect.fnUntraced(function* ({ record, add, addTop }) {
    const found = Option.all([yield* elementAt(record), yield* elementAt(add)]);
    if (Option.isNone(found)) return Component.noop;
    const [fields, button] = found.value;
    const field = isFocusFree(button) ? firstFieldOf(fields) : undefined;
    field?.focus({ preventScroll: addTop !== null });
    if (addTop === null) return Component.noop;
    keepAt(button, addTop);
    if (field !== undefined && !isInSight(field))
      field.scrollIntoView({ block: "nearest", inline: "nearest" });
    return Component.noop;
  }),
);

const FocusAfterRemove = Command.make(
  "AstryxListInput.FocusAfterRemove",
  { args: { next: Renderer.Ref, add: Renderer.Ref } },
  Effect.fnUntraced(function* ({ next, add }) {
    const found = Option.all([yield* elementAt(next), yield* elementAt(add)]);
    if (Option.isSome(found) && isFocusFree(found.value[1]))
      found.value[0].focus();
    return Component.noop;
  }),
);

const HeldListInput = Html.component({
  name: "AstryxListInput",
  props: Schema.Struct({
    ...behaviorFields,
    keys: Schema.Array(Schema.String),
    busy: Schema.Boolean,
    maxItems: Schema.optional(Schema.Number),
  }),
  model: Schema.Struct({
    /** The records the caller was asked for and has not added. */
    adds: Schema.Number,
    /** The keys of the records it was asked to remove, and has not. */
    removing: Schema.Array(Schema.String),
    /** The last press of Add, until the next paint. */
    justPressed: Schema.NullOr(
      Schema.Struct({
        /** Where to keep the button. */
        top: Schema.NullOr(Schema.Number),
      }),
    ),
    /** Where a pointer last went down on Add. */
    pressedTop: Schema.NullOr(Schema.Number),
    news: Schema.NullOr(News),
  }),
  message: ListInputMessage,
  events: ListInputEvents,
  restore: false,
}).make({
  init: () => ({
    adds: 0,
    removing: [],
    justPressed: null,
    pressedTop: null,
    news: null,
  }),
  onPropsChange: ({ keys }, previous) =>
    keys.length === previous.keys.length &&
    keys.every((key, index) => key === previous.keys[index])
      ? undefined
      : ListInputMessage.ChangedKeys({ previous: previous.keys }),
  update: ($, message) => {
    const { model, props } = $;
    const { keys } = props;
    const isOff = props.disabled === true || props.busy;
    const isFull =
      props.maxItems !== undefined && keys.length >= props.maxItems;
    return ListInputMessage.match(message, {
      PressedDownAdd: () =>
        $.run(
          HtmlCommand.measure(Add, (box) =>
            ListInputMessage.MeasuredAdd({
              top: Option.getOrNull(Option.map(box, ({ top }) => top)),
            }),
          ),
        ),
      MeasuredAdd: ({ top }) => $.evolve({ pressedTop: () => top }),
      PressedAdd: ({ isPointer }) =>
        isOff || isFull
          ? model
          : $.evolve({
              adds: (adds) => adds + 1,
              justPressed: () => ({ top: isPointer ? model.pressedTop : null }),
            })
              .run(
                HtmlCommand.waitForPaint(() =>
                  ListInputMessage.StoppedKeepingAdd(),
                ),
              )
              .emit(ListInputEvents.Added()),
      StoppedKeepingAdd: () => $.evolve({ justPressed: null }),
      PressedRemove: ({ key }) => {
        const index = keys.indexOf(key);
        return isOff || index === -1
          ? model
          : $.evolve({
              removing: (removing) => [
                ...removing.filter((other) => other !== key),
                key,
              ],
            }).emit(ListInputEvents.Removed({ key, index }));
      },
      ReorderedRecords: ({ from, to }) =>
        isOff ? model : $.emit(ListInputEvents.Reordered({ from, to })),
      ChangedKeys: ({ previous }) => {
        const { adds, removing, justPressed } = model;
        const start = keys.findLastIndex((key) => previous.includes(key)) + 1;
        const added = keys.slice(start, start + adds);
        const removed = removing.filter((key) => !keys.includes(key));
        const changes = [
          ...removed.map((key) => ({
            kind: "Removed" as const,
            position: previous.indexOf(key) + 1,
          })),
          ...added.map((_key, index) => ({
            kind: "Added" as const,
            position: start + index + 1,
          })),
        ];
        if (changes.length === 0) return model;
        const next = $.evolve({
          // An answer at once is to the last press: the ones before were refused.
          adds:
            added.length > 0 && justPressed !== null ? 0 : adds - added.length,
          removing: () => removing.filter((key) => keys.includes(key)),
          news: (last) => ({ changes, id: (last?.id ?? 0) + 1 }),
        });
        const record = added.at(-1);
        if (record !== undefined)
          return next.run(
            ShowAdded.make({
              record: Fields.at(record),
              add: Add,
              addTop: justPressed?.top ?? null,
            }),
          );
        const place = Math.max(...removed.map((key) => previous.indexOf(key)));
        const neighbor = keys[Math.min(place, keys.length - 1)];
        return next.run(
          FocusAfterRemove.make({
            next: neighbor === undefined ? Add : Remove.at(neighbor),
            add: Add,
          }),
        );
      },
      LeftList: () => $.evolve({ adds: 0, removing: [] }),
    });
  },
  parts: (p, model) => {
    const { keys, disabled, busy, maxItems, reorderable } = p.props;
    const isOff = disabled === true || busy;
    const isFull = maxItems !== undefined && keys.length >= maxItems;
    return p.child(KitSortableList.SortableList, {
      props: { items: reorderable === true ? keys : [], disabled: isOff },
      onEmit: ({ from, to }) => ListInputMessage.ReorderedRecords({ from, to }),
      parts: (sortable) => ({
        sortable,
        news: model.news,
        fieldKey: (key: string, column: string) =>
          p.id("field", `${key}/${column}`),
        itemStatusId: (key: string) => p.id("item-status", key),
        group: p.part("div", (b) =>
          // A field may handle `focusout`, which would then not get here.
          b.onMount(
            TrackLeaving().pipe(Mount.map(() => ListInputMessage.LeftList())),
          ),
        ),
        fields: p.part("div", (b, key: string) => b.ref(Fields.at(key))),
        add: p.part("button", (b) =>
          b
            .ref(Add)
            .attr("type", "button")
            .disabled(disabled === true || isFull)
            .forward(
              afterButtonLook({ "aria-disabled": busy ? "true" : undefined }),
            )
            .on("pointerdown", ListInputMessage.PressedDownAdd())
            .on("click", ({ clickCount }) =>
              ListInputMessage.PressedAdd({ isPointer: clickCount > 0 }),
            ),
        ),
        remove: p.part("button", (b, key: string) =>
          b
            .ref(Remove.at(key))
            .attr("type", "button")
            .attr("aria-disabled", isOff ? "true" : undefined)
            .on("click", ListInputMessage.PressedRemove({ key })),
        ),
      }),
    });
  },
});

/** What `renderInput` gets to draw one field of one record. */
export interface ListInputRenderContext<T> {
  readonly item: T;
  readonly index: number;
  /** Tells the field apart from every other; pass it on as the field's `key`. */
  readonly key: string;
  /** Names the field, with the record's place after the first record. */
  readonly label: string;
  /** The column's own label shows, so the field hides its. */
  readonly isLabelHidden: true;
  /** While the list is disabled or loading. */
  readonly isDisabled: boolean;
  readonly isLoading: boolean;
}

export interface ListInputColumn<T, M, R = never> {
  /** Unique in `columns`. */
  readonly key: string;
  /** Shown above the first record's field, and above each field once they stack. */
  readonly header: string;
  /** `proportional(n, {minWidth})` or `pixel(n)`; one share of at least 140px by default. */
  readonly width?: ColumnWidth | undefined;
  /** Draws the field with the caller's own messages. */
  readonly renderInput: (
    context: ListInputRenderContext<T>,
  ) => View.Input<M, R>;
}

/** The props that draw the list, with Astryx's names and values. */
export interface ListInputLookProps<T, M, R = never> extends Omit<
  FieldLookProps,
  "statusVariant" | "width" | "formLayout"
> {
  /** The records, in order. */
  readonly value: readonly T[];
  /** Unique in `value`, and the same for as long as the record lives. */
  readonly getItemKey: (item: T) => string;
  readonly columns: readonly ListInputColumn<T, M, R>[];
  /** One record, in "Add guest" and "Remove guest 2"; "item" by default. */
  readonly itemName?: string | undefined;
  /** What is wrong with a whole record, in a box below its fields. */
  readonly getItemStatus?:
    | ((
        item: T,
        index: number,
      ) =>
        | { readonly type: FieldStatusType; readonly message: string }
        | undefined)
    | undefined;
  /** Shows the list as busy and lets nothing change. */
  readonly isLoading?: boolean | undefined;
  /** Add is disabled from this many records on. */
  readonly maxItems?: number | undefined;
  /** `end` by default, beside Remove. */
  readonly handlePlacement?: SortableHandlePlacement | undefined;
  /**
   * `adaptive` by default; `always` with the handle at the end keeps Remove
   * shown too.
   */
  readonly handleRevealBehavior?: SortableHandleRevealBehavior | undefined;
}

export type ListInputProps<T, M, R = never> = ListInputLookProps<T, M, R> &
  View.Child.Options<ListInputBehaviorProps, ListInputEvents, M> & {
    /** Shown while `props.invalid`. */
    readonly error?: string | undefined;
  };

export const ListInputOmittedProps = {
  onChange: {
    rule: "kit-owns-it",
    reason:
      "The `Added`, `Removed` and `Reordered` events. A field's edit is the message `renderInput` gives it.",
  },
  createItem: {
    rule: "kit-owns-it",
    reason: "The caller makes the record as it handles `Added`.",
  },
  getFieldStatus: {
    rule: "kit-owns-it",
    reason: "`renderInput` passes the field its own `error` or `status`.",
  },
  isDisabled: { rule: "kit-owns-it", reason: "`props.disabled`." },
  reorderable: {
    rule: "kit-owns-it",
    reason:
      "`props.reorderable` and the `Reordered` event, with the handle's look in `handlePlacement` and `handleRevealBehavior`. The kit's `SortableList` can't hold single rows in place, so there is no `isReorderable`.",
  },
  animatedLayout: {
    rule: "react-runtime",
    reason: "Measures the rows between React's commits to glide them.",
  },
  containerClassName: {
    rule: "kit-owns-it",
    reason: "`containerXstyle` takes StyleX styles.",
  },
  containerStyle: {
    rule: "kit-owns-it",
    reason: "`containerXstyle` takes StyleX styles.",
  },
  controlClassName: {
    rule: "kit-owns-it",
    reason: "`controlXstyle` takes StyleX styles.",
  },
  controlStyle: {
    rule: "kit-owns-it",
    reason: "`controlXstyle` takes StyleX styles.",
  },
} satisfies OmittedProps;

type ListInputParts = Component.Headless.Parts<typeof HeldListInput>;

const drawRecords = <T, M, R>(
  h: Html.H<M>,
  list: ListInputParts,
  props: ListInputProps<T, M, R>,
  isDisabled: boolean,
) => {
  const { value, columns, itemName = "item" } = props;
  const { sortable } = list;
  const isLoading = props.isLoading === true;
  const isOff = isDisabled || isLoading;
  const isReorderable = props.props?.reorderable === true;
  const isAtStart = isReorderable && props.handlePlacement === "start";
  const isAtEnd = isReorderable && !isAtStart;
  const isShown = props.handleRevealBehavior === "always";
  const past = <A>(shown: A, hidden: A) =>
    isAtStart && (isShown ? shown : hidden);
  const layout = isAtEnd ? styles.rowWithRemoveAndHandle : styles.rowWithRemove;
  const tracks = columns.map(({ width }) => trackOf(width)).join(" ");

  const columnLabel = (index: number, header: string) =>
    withStyleX(elementOf(h, "span"), [
      styles.columnLabel,
      index > 0 && styles.repeatedColumnLabel,
    ])
      .attr("aria-hidden", "true")
      .children(header);

  const handle = (key: string, place: string) =>
    sortable.handle({
      element: handleButton(h, `Reorder ${place}`, {
        isAtStart,
        isAdaptive: isAtStart && !isShown,
        hangs: isAtStart && !isShown,
      }),
      id: key,
    });

  const cell = (
    item: T,
    index: number,
    key: string,
    column: ListInputColumn<T, M, R>,
    isHandleCell: boolean,
  ) => {
    const { header } = column;
    const place = `${itemName} ${String(index + 1)}`;
    const content = column.renderInput({
      item,
      index,
      key: list.fieldKey(key, column.key),
      label:
        index === 0 ? header : `${header}, ${place} of ${String(value.length)}`,
      isLabelHidden: true,
      isDisabled: isOff,
      isLoading,
    });
    return withStyleX(elementOf(h, "div"), [
      styles.cellContent,
      styles.fieldCell,
      !isHandleCell &&
        past(styles.stackedAfterShownHandle, styles.stackedAfterHandle),
    ])
      .key(column.key)
      .children(
        isHandleCell
          ? withStyleX(
              columnLabel(index, header),
              past(styles.afterShownHandle, styles.afterHandle),
            )
          : columnLabel(index, header),
        withStyleX(elementOf(h, "div"), [
          styles.cellContent,
          isHandleCell &&
            past(styles.shownHandleControls, styles.handleControls),
        ]).children(
          isHandleCell &&
            withStyleX(elementOf(h, "div"), styles.handleBox)
              .attr(RECORD_HANDLE_ATTR, "")
              .children(handle(key, place)),
          isHandleCell
            ? withStyleX(elementOf(h, "div"), styles.cellContent).children(
                content,
              )
            : content,
        ),
      );
  };

  return value.map((item, index) => {
    const key = props.getItemKey(item);
    const place = `${itemName} ${String(index + 1)}`;
    const status = props.getItemStatus?.(item, index);
    const statusId = list.itemStatusId(key);
    const element = withStyleX(elementOf(h, "li"), [
      styles.item,
      isReorderable && [sortableRowStyle, styles.movable],
    ])
      .attr("aria-describedby", status === undefined ? undefined : statusId)
      .attr("aria-invalid", status?.type === "error" ? "true" : undefined);
    const row = isReorderable
      ? sortable.item({ element, id: key })
      : element.key(key);
    return row.children(
      withStyleX(elementOf(h, "div"), [
        containerReveal(),
        styles.row,
        layout,
      ]).children(
        withStyleX(list.fields(elementOf(h, "div"), key), [
          styles.fields,
          styles.fieldTracks(tracks),
        ]).children(
          columns.map((column, at) =>
            cell(item, index, key, column, isAtStart && at === 0),
          ),
        ),
        withStyleX(elementOf(h, "div"), [
          styles.controlCell,
          !(isAtEnd && isShown) && revealedContent({ isLayoutPreserved: true }),
        ]).children(
          columnLabel(index, "\u00A0"),
          withStyleX(elementOf(h, "div"), styles.controls).children(
            Tooltip(h, {
              key: `remove/${key}`,
              content: isOff
                ? `Remove is unavailable while the list is ${isDisabled ? "disabled" : "loading"}`
                : `Remove ${place}`,
              view: ({ trigger }) =>
                IconButton(h, {
                  label: `Remove ${place}`,
                  icon: Icon(h, { icon: "close", size: "sm" }),
                  variant: "ghost",
                  size: "md",
                  element: list.remove(elementOf(h, "button"), key),
                  tooltip: trigger,
                  xstyle: isAtEnd
                    ? undefined
                    : (styles.atListEnd as unknown as stylex.StyleXStyles),
                }),
            }),
            isAtEnd && handle(key, place),
          ),
        ),
        status !== undefined &&
          FieldStatus(h, {
            type: status.type,
            message: status.message,
            variant: "detached",
            xstyle: [
              styles.itemStatus,
              styles.beforeControls,
              past(styles.statusAfterShownHandle, styles.statusAfterHandle),
            ],
          }).attr("id", statusId),
      ),
    );
  });
};

/** A list of records the user adds to, edits in place, orders and removes from. */
export const ListInput = <T, M, R = never>(
  h: Html.H<M>,
  props: ListInputProps<T, M, R>,
): View.Child<M, Types.NoInfer<R>> => {
  const { value, itemName = "item" } = props;
  const isLoading = props.isLoading === true;
  const isReorderable = props.props?.reorderable === true;
  const isAtStart = isReorderable && props.handlePlacement === "start";
  const isShown = props.handleRevealBehavior === "always";
  return HeldListInput(h, {
    key: props.key,
    props: {
      ...props.props,
      keys: value.map(props.getItemKey),
      busy: isLoading,
      maxItems: props.maxItems,
    },
    onEmit: props.onEmit,
    view: (list) => {
      const { sortable, news } = list;
      const { announcement } = sortable;
      return TextField(h, {
        id: "list-input",
        look: { ...props, statusVariant: "detached" },
        props: {
          disabled: props.props?.disabled,
          invalid: props.props?.invalid,
        },
        error: props.error,
        isGroup: true,
        describesGroup: true,
        control: ({ group, isDisabled, describedBy }) => {
          const records = withStyleX(elementOf(h, "ol"), styles.list)
            .attr("role", "list")
            .attr("aria-label", props.label);
          return withStyleX(
            withThemeProps(
              list.group(group(elementOf(h, "div"))),
              "list-input",
              {
                state: isLoading
                  ? "loading"
                  : isDisabled
                    ? "disabled"
                    : undefined,
              },
            ),
            [
              styles.group,
              isAtStart &&
                (isShown
                  ? styles.groupWithShownStartHandles
                  : styles.groupWithHangingHandles),
              props.controlXstyle,
            ],
          )
            .attr("aria-describedby", describedBy)
            .attr("aria-busy", isLoading ? "true" : undefined)
            .children(
              (isReorderable ? sortable.list(records) : records).children(
                value.length === 0
                  ? withStyleX(elementOf(h, "li"), styles.emptyItem).children(
                      EmptyState(h, {
                        title: `No ${itemName} added yet`,
                        description: `Each ${itemName} you add appears here.`,
                        isCompact: true,
                      }),
                    )
                  : drawRecords(h, list, props, isDisabled),
              ),
              withStyleX(elementOf(h, "div"), [
                styles.actionRow,
                isReorderable && !isAtStart
                  ? styles.rowWithRemoveAndHandle
                  : styles.rowWithRemove,
              ]).children(
                Button(h, {
                  label: `Add ${itemName}`,
                  variant: "secondary",
                  size: "md",
                  width: "100%",
                  isLoading,
                  element: list.add(elementOf(h, "button")),
                  xstyle: [styles.cellContent, styles.beforeControls],
                }),
              ),
              VisuallyHidden(h, { as: "div" })
                .attr("role", "status")
                .children(
                  news !== null &&
                    elementOf(h, "span")
                      .key(String(news.id))
                      .children(
                        news.changes
                          .map(
                            ({ kind, position }) =>
                              `${kind} ${itemName} ${String(position)}.`,
                          )
                          .join(" "),
                      ),
                ),
              isReorderable &&
                sortableStatus(
                  h,
                  sortable,
                  announcement &&
                    announceInEnglish(
                      announcement,
                      `${itemName} ${String(value.findIndex((item) => props.getItemKey(item) === announcement.id) + 1)}`,
                    ),
                ),
            );
        },
      });
    },
  });
};
