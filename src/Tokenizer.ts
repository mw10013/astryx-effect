// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Tokenizer`, its look ported from Astryx 0.7.23
 * `Tokenizer/Tokenizer.tsx`, and drawn on the kit's `Combobox` with
 * `multiple` and its chips. The field around it, its label, description and
 * message box, is `field.ts`'s; each pick is this repo's `Token`, and the
 * list is `Typeahead`'s.
 *
 * The behavior is the kit's, as `effect/ui/kit/Combobox` documents it: the
 * keyboard, the popup, the chips and the form inputs. Backspace in an empty
 * input removes the last token. A token's remove button is the kit's
 * `chipRemove`, and the clear button its `clear`; neither takes focus from
 * the input. Where Astryx's Shift+Tab reaches each remove button, the kit's
 * ArrowLeft, from the start of the input, moves to the last token, and
 * Backspace or Delete there removes it. Escape closes the list and clears
 * the query; unlike the kit's, it never clears the tokens.
 *
 * Astryx's `searchSource` is `props.items`. The tokenizer lists the items
 * the kit's matcher finds for the query, without the picked ones, up to
 * `maxMenuItems`, and with `hasCreate` a `Create "<query>"` row after them
 * while no item's label is the query. Unlike Astryx's, when the query is an
 * unpicked item's value, that row is the item instead of the create row: a
 * created item's value is its text, so creating it would give two items one
 * value. Values are compared by case, labels are not. It emits `Queried` as
 * the query changes, so an app that searches a server-side list replaces
 * `items` with the results, and sets `props.filter` to `none` when the server
 * matches otherwise. The picks are items, value and label, so a token keeps
 * its label once the results no longer hold it.
 *
 * The tokenizer holds whether its list is open and the query, and refuses to
 * close on an Enter with no row highlighted, as `Typeahead` does. Enter
 * submits a form only while the list is closed, as in Astryx. With
 * `hasEntriesOnFocus`, focus opens the list; without it the list opens from
 * `minQueryLength` characters. At `maxEntries` the input hides and the list
 * stays shut.
 *
 * Each token sits in the kit's chip, a `<div>` that takes focus with the
 * arrow keys, where Astryx's token is the row's item. Unlike Astryx's, a
 * disabled field is natively `disabled`, as the kit makes it, so it leaves
 * the tab order.
 *
 * Left out: async and debounced search (`debounceMs`, the busy spinner);
 * `endContent`; `tokenOverflowBehavior`; the bottom sheet; the end lane's
 * measured reserve, which here is the sum of what the lane draws;
 * `renderToken` and `renderItem`; `disabledMessage` and `labelTooltip`;
 * `statusVariant: 'tooltip'`, which hides the status message behind hover
 * and focus; use `attached` or `detached` (#146).
 */

import { sizeVars, spacingVars } from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as KitCombobox from "effect/ui/kit/Combobox";
import * as UiSchema from "effect/ui/UiSchema";

import { clearButton } from "./DateInput.ts";
import {
  type FieldLookProps,
  type FieldLookStatusType,
  type FieldStatusType,
  type FieldStatusVariant,
  resolveOptionality,
  statusBorderStyles,
  statusHoverShadowStyles,
  TextField,
  wrapperStyles,
} from "./field.ts";
import type { Glyph } from "./glyph.ts";
import { Icon } from "./Icon.ts";
import type { IconName } from "./icons.ts";
import type { InputGroupMember } from "./inputGroupMember.ts";
import {
  elementOf,
  LAYER_GUTTER,
  type OmittedProps,
  sharedOmissions,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { HoldPopupLayer, keepInputKeys } from "./listField.ts";
import { LOCALE } from "./locale.ts";
import { Spinner } from "./Spinner.ts";
import { Token } from "./Token.ts";
import { typeaheadInputStyles, typeaheadPopup } from "./Typeahead.ts";

export type TokenizerSize = "sm" | "md" | "lg";
export type TokenizerStatusType = FieldStatusType;
export type TokenizerLookStatusType = FieldLookStatusType;
export type TokenizerStatusVariant = FieldStatusVariant;

const END_LANE_INSET = spacingVars["--spacing-2"];
const TOKEN_ROW_INSET = `calc(${spacingVars["--spacing-1"]} - 1px)`;
const END_LANE_RESERVE_VAR = "--_tokenizer-end-lane-reserve";
const INPUT_TEXT_INSET = `calc(${spacingVars["--spacing-2"]} - ${spacingVars["--spacing-1"]} + 1px)`;
const INPUT_CARET_ROOM = "2px";

// Copied from Astryx 0.7.23 `Tokenizer/Tokenizer.tsx`. `chips` is the
// port's: the kit's chips `<div>`, which leaves the row to its children.
const styles = stylex.create({
  wrapper: {
    position: "relative",
    flexWrap: "wrap",
    gap: spacingVars["--spacing-1"],
    cursor: {
      default: "text",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    height: "auto",
  },
  wrapperWithTokens: {
    paddingBlock: TOKEN_ROW_INSET,
    paddingInline: TOKEN_ROW_INSET,
    paddingInlineEnd: `calc(${TOKEN_ROW_INSET} + var(${END_LANE_RESERVE_VAR}, 0px))`,
    rowGap: TOKEN_ROW_INSET,
  },
  inputReserve: {
    paddingInlineEnd: `var(${END_LANE_RESERVE_VAR}, 0px)`,
  },
  startIconWithTokens: {
    marginInlineStart: INPUT_TEXT_INSET,
    position: "relative",
    zIndex: 1,
  },
  token: {
    display: "flex",
    flexShrink: 0,
    maxWidth: "100%",
    position: "relative",
    zIndex: 1,
  },
  endSection: {
    position: "absolute",
    insetInlineEnd: END_LANE_INSET,
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-2"],
    flexShrink: 0,
    zIndex: 1,
  },
  idleSpinner: {
    visibility: "hidden",
    contentVisibility: "hidden",
  },
  inputAtMax: {
    width: 0,
    minWidth: 0,
    flex: "0 0 0",
    padding: 0,
    opacity: 0,
    position: "absolute",
  },
  inputCompact: {
    position: "relative",
    boxSizing: "border-box",
    zIndex: 0,
    minWidth: {
      default: "40px",
      ":placeholder-shown:is(:not(:focus), :read-only)": 0,
      ":placeholder-shown:focus:not(:read-only)": `calc(${INPUT_TEXT_INSET} + ${INPUT_CARET_ROOM})`,
    },
    flex: {
      default: "1 1 40px",
      ":placeholder-shown": "1 1 0px",
    },
    width: 0,
    marginInlineStart: {
      default: 0,
      ":placeholder-shown:is(:not(:focus), :read-only)": `calc(-1 * ${spacingVars["--spacing-1"]})`,
    },
    marginInlineEnd: {
      default: 0,
      ":placeholder-shown:focus:not(:read-only)": `calc(-1 * ${INPUT_CARET_ROOM})`,
    },
    paddingInlineStart: {
      default: INPUT_TEXT_INSET,
      ":placeholder-shown:is(:not(:focus), :read-only)": 0,
    },
    paddingInlineEnd: 0,
  },
  inGroupWrapper: {
    flexWrap: "nowrap",
  },
  // Astryx's scrollable area owns the track's overflow; here it scrolls with
  // no scrollbar and no edge fades.
  inGroupTrack: {
    display: "flex",
    alignItems: "center",
    alignSelf: "stretch",
    flex: "1 1 0",
    minWidth: 0,
    margin: `calc(-1 * ${TOKEN_ROW_INSET})`,
    padding: TOKEN_ROW_INSET,
    overflowX: "auto",
    overflowY: "hidden",
    scrollbarWidth: {
      default: "none",
      "@media (forced-colors: active)": "thin",
    },
  },
  inGroupTrackContent: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-1"],
    flex: "none",
    minWidth: "100%",
  },
  inGroupInput: {
    minWidth: "40px",
    flex: "1 1 40px",
    width: 0,
    paddingInlineStart: INPUT_TEXT_INSET,
  },
  inGroupEndSection: {
    position: "static",
    transform: "none",
    marginInlineStart: TOKEN_ROW_INSET,
  },
  inGroupEndSectionWithTokens: {
    marginInlineEnd: `calc(${END_LANE_INSET} - ${TOKEN_ROW_INSET})`,
  },
  chips: {
    display: "contents",
  },
});

// Copied from Astryx 0.7.23 `Tokenizer/Tokenizer.tsx`.
const sizeStyles = stylex.create({
  sm: { minHeight: sizeVars["--size-element-sm"] },
  md: { minHeight: sizeVars["--size-element-md"] },
  lg: { minHeight: sizeVars["--size-element-lg"] },
});

// Copied from Astryx 0.7.23 `Tokenizer/Tokenizer.tsx`.
const endSectionSizeStyles = stylex.create({
  sm: {
    top: `calc(${sizeVars["--size-element-sm"]} / 2 - 1px)`,
    transform: "translateY(-50%)",
  },
  md: {
    top: `calc(${sizeVars["--size-element-md"]} / 2 - 1px)`,
    transform: "translateY(-50%)",
  },
  lg: {
    top: `calc(${sizeVars["--size-element-lg"]} / 2 - 1px)`,
    transform: "translateY(-50%)",
  },
});

// The widths of what the end lane draws: the small spinner's frame, the
// clear button and the status icon.
const SPINNER_WIDTH = "14px";
const CLEAR_WIDTH = "20px";
const STATUS_ICON_WIDTH = "1.25rem";

// Astryx's prefix for the create row's value, before the query it creates.
const CREATE = "__xds_create__";

/** A pick: the value it stands for and the label its token and row show. */
export const TokenizerItem = Schema.Struct({
  value: Schema.String,
  label: Schema.String,
});
export type TokenizerItem = typeof TokenizerItem.Type;

/** The behavior props the tokenizer passes to the kit. */
export const TokenizerProps = Schema.Struct({
  /** The picked items, in order, each drawn as a token. */
  value: Schema.Array(TokenizerItem),
  /** The items to search, which an app may replace on `Queried`. */
  items: Schema.Array(TokenizerItem),
  /** How the query matches an item's label; `contains` by default. */
  filter: Schema.optional(KitCombobox.ComboboxFilterMode),
  disabled: Schema.optional(Schema.Boolean),
  required: Schema.optional(Schema.Boolean),
  name: Schema.optional(Schema.String),
  form: Schema.optional(Schema.String),
  id: Schema.optional(Schema.String),
});
export type TokenizerProps = typeof TokenizerProps.Type;

const HeldProps = Schema.Struct({
  ...TokenizerProps.fields,
  maxEntries: Schema.optional(Schema.Number),
  maxMenuItems: Schema.Number,
  minQueryLength: Schema.Number,
  hasEntriesOnFocus: Schema.Boolean,
  hasCreate: Schema.Boolean,
});
type HeldProps = typeof HeldProps.Type;

/**
 * What the tokenizer emits: `Picked`, the whole new selection; `Created`,
 * the trimmed query of the create row picked and the selection with it
 * added, Astryx's `create` change; and `Queried`, the query as it changes.
 */
export const TokenizerEvents = UiSchema.TaggedEnum({
  Picked: { value: Schema.Array(TokenizerItem) },
  Created: { value: Schema.Array(TokenizerItem), query: Schema.String },
  Queried: { query: Schema.String },
});

const TokenizerMessage = UiSchema.TaggedEnum({
  RequestedOpenTokenizer: {},
  RequestedCloseTokenizer: {},
  RequestedTokenizerQuery: { query: Schema.String },
  PickedTokenizer: { value: KitCombobox.ComboboxValue },
  FocusedTokenizer: {},
  PressedTokenizerEnter: {},
});

const filter = KitCombobox.makeComboboxFilter(LOCALE);

const isAtMaxOf = (props: HeldProps) =>
  props.maxEntries !== undefined && props.value.length >= props.maxEntries;

/**
 * The rows the list draws for a query: the matching items not picked, up to
 * `maxMenuItems`, then, while no label is the query, the create row, or the
 * item that already has the query as its value.
 */
const rowsOf = (props: HeldProps, query: string): readonly TokenizerItem[] => {
  if (isAtMaxOf(props)) return [];
  const picked = new Set(props.value.map(({ value }) => value));
  const mode = props.filter ?? "contains";
  const results = props.items
    .filter(
      ({ value, label }) =>
        !picked.has(value) && (mode === "none" || filter[mode](label, query)),
    )
    .slice(0, props.maxMenuItems);
  const trimmed = query.trim();
  const lower = trimmed.toLowerCase();
  const isTaken =
    picked.has(trimmed) ||
    [...props.value, ...results].some(
      ({ label }) => label.toLowerCase() === lower,
    );
  if (!props.hasCreate || trimmed === "" || isTaken) return results;
  const itemOrCreate = props.items.find(({ value }) => value === trimmed) ?? {
    value: `${CREATE}${trimmed}`,
    label: `Create "${trimmed}"`,
  };
  return results.includes(itemOrCreate) ? results : [...results, itemOrCreate];
};

const valuesOf = (value: KitCombobox.ComboboxValue): readonly string[] =>
  value === null ? [] : typeof value === "string" ? [value] : value;

/**
 * The kit's `Combobox` with `multiple`, holding `open` and the query in its
 * Model. It turns each kit pick into the picked items. Its parts are the
 * kit's, its `inputGroup` the bordered box, and `isAtMax`.
 */
const HeldTokenizer = Html.component({
  name: "AstryxTokenizer",
  props: HeldProps,
  model: Schema.Struct({ open: Schema.Boolean, query: Schema.String }),
  message: TokenizerMessage,
  events: TokenizerEvents,
  restore: false,
}).make({
  init: () => ({ open: false, query: "" }),
  update: {
    RequestedOpenTokenizer: ($) => $.evolve({ open: true }),
    RequestedCloseTokenizer: ($) => {
      const closed = $.evolve({ open: false, query: "" });
      return $.model.query === ""
        ? closed
        : closed.emit(TokenizerEvents.Queried({ query: "" }));
    },
    RequestedTokenizerQuery: ($, { query }) =>
      query === $.model.query
        ? $.model
        : $.evolve({ query }).emit(TokenizerEvents.Queried({ query })),
    PickedTokenizer: ($, { value }) => {
      const values = valuesOf(value);
      const created = values
        .find((next) => next.startsWith(CREATE))
        ?.slice(CREATE.length);
      if (created !== undefined) {
        return $.emit(
          TokenizerEvents.Created({
            value: [...$.props.value, { value: created, label: created }],
            query: created,
          }),
        );
      }
      const known = new Map(
        [...$.props.items, ...$.props.value].map((item) => [item.value, item]),
      );
      return $.emit(
        TokenizerEvents.Picked({
          value: values.flatMap((next) => known.get(next) ?? []),
        }),
      );
    },
    FocusedTokenizer: ($) =>
      $.props.hasEntriesOnFocus && !isAtMaxOf($.props)
        ? $.evolve({ open: true })
        : $.model,
    PressedTokenizerEnter: ($) => $.model,
  },
  parts: (p, model) => {
    const {
      value,
      items,
      filter: _filter,
      maxEntries: _maxEntries,
      maxMenuItems: _maxMenuItems,
      minQueryLength,
      hasEntriesOnFocus,
      hasCreate: _hasCreate,
      ...props
    } = p.props;
    const isAtMax = isAtMaxOf(p.props);
    const picked = new Set(value.map((item) => item.value));
    const isQueryShort =
      !hasEntriesOnFocus && model.query.length < minQueryLength;
    const open = model.open && !isQueryShort && !isAtMax;
    return p.child(KitCombobox.Combobox, {
      props: {
        ...props,
        open,
        inputValue: model.query,
        items: [...value, ...items.filter((item) => !picked.has(item.value))],
        filteredItems: rowsOf(p.props, model.query),
        value: value.map((item) => item.value),
        multiple: true,
        autoHighlight: true,
        openOnInputClick: hasEntriesOnFocus,
        locale: LOCALE,
        side: "bottom",
        align: "start",
        sideOffset: 4,
        collisionPadding: LAYER_GUTTER,
      },
      onEmit: {
        RequestedOpen: () => TokenizerMessage.RequestedOpenTokenizer(),
        // "none" is an Enter keyup with no row highlighted, where Astryx's
        // Enter leaves the list open and the query as typed.
        RequestedClose: ({ reason }) =>
          reason === "none"
            ? undefined
            : TokenizerMessage.RequestedCloseTokenizer(),
        Picked: ({ value: next }) =>
          TokenizerMessage.PickedTokenizer({ value: next }),
        // While open, the kit's "input-clear" only comes with a close request,
        // whose reason it lacks: the granted close clears the query.
        RequestedInputValue: ({ inputValue, reason }) =>
          open && reason === "input-clear"
            ? undefined
            : TokenizerMessage.RequestedTokenizerQuery({ query: inputValue }),
        Highlighted: () => undefined,
        Settled: () => undefined,
      },
      parts: (combobox) => {
        // Apart from the Enter handler below, which cancels its key: a dialog
        // around the field takes this Escape too.
        const escapable = p.part(keepInputKeys(combobox.input, { open }), (b) =>
          b.on("keydown", ({ composing, key }) =>
            key === "Escape" && !open && !composing
              ? TokenizerMessage.RequestedCloseTokenizer()
              : undefined,
          ),
        );
        return {
          ...combobox,
          isAtMax,
          inputGroup: p.part(combobox.inputGroup, (b) =>
            b.on("focusin", () => TokenizerMessage.FocusedTokenizer()),
          ),
          positioner: p.part(combobox.positioner, (b) =>
            open ? b.onMount(HoldPopupLayer()) : b,
          ),
          // The kit leaves an Enter with no row highlighted to the browser,
          // which would submit the form around the field.
          input: p.part(escapable, (b) =>
            b.on(
              "keydown",
              ({ composing, key }) =>
                open && key === "Enter" && !composing
                  ? TokenizerMessage.PressedTokenizerEnter()
                  : undefined,
              { preventDefault: true },
            ),
          ),
        };
      },
    });
  },
});

type HeldOptions<M> = Parameters<typeof HeldTokenizer<M>>[1];

/** The props that draw the field, with Astryx's names and values. */
export interface TokenizerLookProps extends FieldLookProps {
  /** The input's text while nothing is picked. */
  readonly placeholder?: string | undefined;
  /** `md` by default. */
  readonly size?: TokenizerSize | undefined;
  /** A glyph, or a registered name, before the tokens. */
  readonly startIcon?: Glyph | IconName | undefined;
  /** The most picks; at it the input hides and the list stays shut. */
  readonly maxEntries?: number | undefined;
  /** A button that removes every token. */
  readonly hasClear?: boolean | undefined;
  /** A `Create "<query>"` row after the matches while no label or value is it. */
  readonly hasCreate?: boolean | undefined;
  /** Opens the list on focus, before anything is typed. */
  readonly hasEntriesOnFocus?: boolean | undefined;
  /** The most matches the list draws; 10 by default. */
  readonly maxMenuItems?: number | undefined;
  /** The query's length before the list opens; 1 by default. */
  readonly minQueryLength?: number | undefined;
  /** The list's text when nothing matches; "No results found" by default. */
  readonly emptySearchText?: string | undefined;
  /** Focuses the input once it is drawn. */
  readonly hasAutoFocus?: boolean | undefined;
}

export interface TokenizerOptions<M> extends TokenizerLookProps {
  /** Names the instance under its parent; two tokenizers there each need one. */
  readonly key?: string | undefined;
  /** The kit's props and `Field`'s `invalid`. */
  readonly props: TokenizerProps & { readonly invalid?: boolean | undefined };
  /** `Picked`, `Created` and `Queried`. */
  readonly onEmit?: HeldOptions<M>["onEmit"];
  /** The kit's error part while `props.invalid`; "Invalid value", hidden, when left out. */
  readonly error?: string | undefined;
  /**
   * The `InputGroup` the tokenizer sits in, which its members callback hands
   * over. The group then draws the label, description and message, and the
   * tokenizer draws only its bordered box and popup, joined to its
   * neighbours, on one row.
   */
  readonly inputGroup?: InputGroupMember | undefined;
}

export const TokenizerOmittedProps = {
  searchSource: {
    rule: "kit-owns-it",
    reason:
      "`props.items`, which the kit's matcher filters; an app that searches a server replaces them on `Queried`.",
  },
  value: {
    rule: "kit-owns-it",
    reason:
      "`props.value`, the picked items, the kit's `value` with `multiple`.",
  },
  onChange: { rule: "kit-owns-it", reason: "`Picked` and `Created`." },
  onChangeQuery: {
    rule: "kit-owns-it",
    reason: "`Queried`, after the kit's `RequestedInputValue`.",
  },
  isDisabled: {
    rule: "kit-owns-it",
    reason: "The kit's and `Field`'s `props.disabled`.",
  },
  htmlName: { rule: "kit-owns-it", reason: "The kit's `props.name`." },
  renderToken: {
    rule: "react-runtime",
    reason: "A React render function; a token draws its item's `label`.",
  },
  renderItem: {
    rule: "react-runtime",
    reason: "A React render function; an item draws its `label`.",
  },
  menu: {
    rule: "react-runtime",
    reason:
      "A React render function around the list, or a dialog in its place.",
  },
  handleRef: sharedOmissions.ref,
  disabledMessage: {
    rule: "out-of-scope",
    reason: "A tooltip on the field, which no caller in the app shows.",
  },
  labelTooltip: {
    rule: "out-of-scope",
    reason: "A tooltip beside the label, which no caller in the app shows.",
  },
  debounceMs: {
    rule: "out-of-scope",
    reason:
      "The delay before an async search; the app debounces its own fetch on `Queried`.",
  },
  menuWidth: {
    rule: "out-of-scope",
    reason:
      "The list is the field's width or wider; no caller in the app fixes it.",
  },
  endContent: {
    rule: "out-of-scope",
    reason:
      "A trailing slot the field would measure to keep tokens clear of it; no caller in the app draws one.",
  },
  tokenOverflowBehavior: {
    rule: "out-of-scope",
    reason:
      "Summarizing tokens that overflow measures the row; the tokens wrap.",
  },
  presentation: {
    rule: "out-of-scope",
    reason: "The bottom sheet; the kit's popup is the one presentation.",
  },
  onOpenChange: {
    rule: "out-of-scope",
    reason:
      "Whether the list shows is the tokenizer's own; no caller in the app reads it.",
  },
  onFocus: { rule: "kit-owns-it", reason: "The kit's `Field` tracks focus." },
  onBlur: { rule: "kit-owns-it", reason: "The kit's `Field` tracks focus." },
  onKeyDown: {
    rule: "kit-owns-it",
    reason: "The kit's combobox owns the input's and the chips' keys.",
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

const flag = (on: boolean) => (on ? "" : undefined);

/**
 * A labelled multi-select with Astryx's look: the label, the description
 * when there is one, the bordered box with a token per pick, the input and
 * the clear button, the message box, and the popup of matches. The
 * tokenizer keeps whether its list is open and its query, so a view that
 * draws several gives each a `key`.
 */
export const Tokenizer = <M>(h: Html.H<M>, options: TokenizerOptions<M>) => {
  const group = options.inputGroup;
  const isInGroup = group !== undefined;
  const size = options.size ?? group?.size ?? "md";
  const { invalid, ...props } = options.props;
  const { isRequired } = resolveOptionality(options);
  const hasTokens = props.value.length > 0;
  return HeldTokenizer(h, {
    key: options.key,
    props: {
      ...props,
      disabled: props.disabled === true || group?.isDisabled === true,
      required: props.required ?? isRequired,
      maxEntries: options.maxEntries,
      maxMenuItems: options.maxMenuItems ?? 10,
      minQueryLength: options.minQueryLength ?? 1,
      hasEntriesOnFocus: options.hasEntriesOnFocus === true,
      hasCreate: options.hasCreate === true,
    },
    onEmit: options.onEmit,
    view: (combobox) =>
      TextField(h, {
        id: "tokenizer",
        look: options,
        props: { disabled: props.disabled, invalid },
        error: options.error,
        inputGroup: group,
        control: ({
          control,
          status,
          isAttached,
          isDisabled,
          describedBy,
          name,
          boxXstyle,
        }) => {
          const { isAtMax } = combobox;
          const hasBusySlot = hasTokens && !isDisabled && !isAtMax;
          const clear =
            options.hasClear === true && hasTokens && !isDisabled
              ? combobox.clear({ element: elementOf(h, "button") })
              : undefined;
          const statusIcon =
            status !== undefined &&
            isAttached &&
            withThemeProps(
              Icon(h, { icon: status, size: "md", color: status }),
              "input-status-icon",
              { size: "md", status },
            );
          const lane = [
            hasBusySlot && SPINNER_WIDTH,
            clear !== undefined && CLEAR_WIDTH,
            statusIcon !== false && STATUS_ICON_WIDTH,
          ].filter((width) => width !== false);
          // Astryx measures the lane; its parts have fixed widths.
          const reserve =
            lane.length === 0
              ? undefined
              : `calc(${END_LANE_INSET} + ${lane.join(" + ")} + ${String(lane.length - 1)} * ${spacingVars["--spacing-2"]})`;
          const tokens = props.value.map((item) =>
            withStyleX(
              combobox.chip({
                element: elementOf(h, "div"),
                value: item.value,
              }),
              [styles.token, focusOutlineStyles.focusVisible],
            ).children(
              Token(h, {
                label: item.label,
                size,
                isDisabled,
                removeElement: isDisabled
                  ? undefined
                  : combobox.chipRemove({
                      element: elementOf(h, "button"),
                      value: item.value,
                    }),
              }),
            ),
          );
          const input = withStyleX(combobox.input(control(h.input)), [
            typeaheadInputStyles.input,
            isDisabled && typeaheadInputStyles.disabled,
            isAtMax
              ? styles.inputAtMax
              : hasTokens
                ? isInGroup
                  ? styles.inGroupInput
                  : styles.inputCompact
                : styles.inputReserve,
          ])
            .attr("type", "text")
            // A space keeps `:placeholder-shown` beside tokens, as Astryx's.
            .attr("placeholder", hasTokens ? " " : options.placeholder)
            .attr("enterkeyhint", "search")
            .attr("autofocus", flag(options.hasAutoFocus === true))
            .attr("data-autofocus", flag(options.hasAutoFocus === true))
            .attr("aria-label", name)
            .attr("aria-describedby", describedBy);
          const row = [
            options.startIcon !== undefined &&
              withStyleX(
                elementOf(h, "span"),
                hasTokens && styles.startIconWithTokens,
              ).children(
                Icon(h, {
                  icon: options.startIcon,
                  size: "sm",
                  color: "secondary",
                }),
              ),
            withStyleX(combobox.chips(elementOf(h, "div")), styles.chips)
              .key("chips")
              .attr("aria-label", options.label)
              .children(...tokens, input),
          ];
          return [
            withStyleX(
              withThemeProps(
                combobox.inputGroup(elementOf(h, "div")),
                "tokenizer",
                {
                  size,
                  status,
                  disabled: isDisabled ? "disabled" : undefined,
                },
              ),
              [
                wrapperStyles.base,
                wrapperStyles.textField,
                styles.wrapper,
                hasTokens && styles.wrapperWithTokens,
                sizeStyles[size],
                isDisabled && wrapperStyles.disabled,
                status !== undefined && statusBorderStyles[status],
                status !== undefined &&
                  !isDisabled &&
                  statusHoverShadowStyles[status],
                isInGroup && styles.inGroupWrapper,
                boxXstyle,
                options.controlXstyle,
              ],
            )
              .attr("aria-label", options.label)
              .style(
                reserve === undefined || isInGroup
                  ? {}
                  : { [END_LANE_RESERVE_VAR]: reserve },
              )
              .children(
                isInGroup
                  ? withStyleX(
                      elementOf(h, "div"),
                      styles.inGroupTrack,
                    ).children(
                      withStyleX(
                        elementOf(h, "div"),
                        styles.inGroupTrackContent,
                      ).children(...row),
                    )
                  : row,
                lane.length > 0 &&
                  withStyleX(elementOf(h, "div"), [
                    styles.endSection,
                    endSectionSizeStyles[size],
                    isInGroup && styles.inGroupEndSection,
                    isInGroup &&
                      hasTokens &&
                      styles.inGroupEndSectionWithTokens,
                  ]).children(
                    hasBusySlot &&
                      withStyleX(
                        Spinner(h, { size: "sm" }),
                        styles.idleSpinner,
                      ).attr("aria-hidden", "true"),
                    clear !== undefined && clearButton(h, "Clear all", clear),
                    statusIcon,
                  ),
              ),
            typeaheadPopup(h, combobox, {
              size,
              selected: undefined,
              emptySearchText: options.emptySearchText,
            }),
          ];
        },
      }),
  });
};
