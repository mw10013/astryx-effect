// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Tokenizer`: the kit's `Combobox` with `multiple` and its chips,
 * inside `fieldParts.ts`'s field, with the look of Astryx 0.7.35
 * `Tokenizer/Tokenizer.tsx`. Each pick is a `Token`, and the input and the
 * list are `Typeahead`'s.
 *
 * The behavior is the kit's, as `effect/ui/kit/Combobox` documents it, and
 * `searchCombobox.ts` holds the rest.
 *
 * Differs: `unfocusedLayer` moves the one field into the top layer, where
 * Astryx draws a second. Unfocused, it keeps its placeholder and clear button.
 *
 * Left out: `statusVariant: 'tooltip'`, which hides the
 * status message behind hover and focus; use `attached` or `detached` (#146).
 */

import {
  colorVars,
  sizeVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Schema from "effect/Schema";
import type * as Component from "effect/ui/Component";
import * as Html from "effect/ui/html/Html";
import * as HtmlMount from "effect/ui/html/HtmlMount";
import type * as KitCombobox from "effect/ui/kit/Combobox";
import type * as Input from "effect/ui/kit/Input";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import { bottomSheetView, sheetButtonTrigger } from "./BottomSheet.ts";
import { Button } from "./Button.ts";
import { ChoiceDrawer, choiceForm } from "./choiceDrawer.ts";
import { clearButton } from "./clearButton.ts";
import {
  attachedStatusIcon,
  type FieldLookProps,
  type FieldStatusType,
  statusBoxStyles,
  TextField,
  wrapperStyles,
} from "./fieldParts.ts";
import type { Glyph } from "./glyph.ts";
import { Icon } from "./Icon.ts";
import type { IconName } from "./icons.ts";
import type { InputGroupMember } from "./inputGroupMember.ts";
import {
  elementOf,
  isRenderable,
  layerGutter,
  type OmittedProps,
  sharedOmissions,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { LOCALE } from "./locale.ts";
import { OverflowList } from "./OverflowList.ts";
import { popupPresentation, type Presentation } from "./popupPresentation.ts";
import { scopeOf } from "./scope.ts";
import {
  everySearchEvent,
  SearchCombobox,
  type SearchItem,
  type SearchOnEmit,
  searchPropsFields,
} from "./searchCombobox.ts";
import { Token, type TokenProps } from "./Token.ts";
import {
  hasPopupContent,
  searchSpinner,
  typeaheadInputStyles,
  type TypeaheadMenu,
  typeaheadPopup,
} from "./Typeahead.ts";

export type TokenizerSize = "sm" | "md" | "lg";
export type TokenizerStatusType = FieldStatusType;

const END_LANE_INSET = spacingVars["--spacing-2"];
const TOKEN_ROW_INSET = `calc(${spacingVars["--spacing-1"]} - 1px)`;
const END_LANE_RESERVE_VAR = "--_tokenizer-end-lane-reserve";
const INPUT_TEXT_INSET = `calc(${spacingVars["--spacing-2"]} - ${spacingVars["--spacing-1"]} + 1px)`;
const INPUT_CARET_ROOM = "2px";
const LAYER_ANCHOR = "--_tokenizer";
// Beside tokens Astryx keeps room for its search spinner.
const SPINNER_WIDTH = "14px";

// Copied from Astryx 0.7.35 `Tokenizer/Tokenizer.tsx`.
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
  truncatedWrapper: {
    flexWrap: "nowrap",
    overflow: "hidden",
  },
  inGroupTrackContentTruncated: {
    width: "100%",
  },
  overflowText: {
    flexShrink: 0,
    whiteSpace: "nowrap",
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    color: colorVars["--color-text-secondary"],
    paddingInline: spacingVars["--spacing-1"],
  },
});

const portStyles = stylex.create({
  sheetInput: { width: "100%", minHeight: sizeVars["--size-element-md"] },
  endContent: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-2"],
  },
  spinnerRoom: {
    width: SPINNER_WIDTH,
  },
  chips: {
    display: "contents",
  },
  // The row the "+N more" is fitted to.
  truncatedChips: {
    display: "flex",
    alignItems: "center",
    flex: "1 1 0",
    minWidth: 0,
  },
  unfoldedList: {
    display: "contents",
  },
  inputTruncated: {
    width: 0,
    minWidth: 0,
    flex: "0 0 0",
    padding: 0,
    opacity: 0,
    position: "absolute",
  },
  layerSpace: {
    width: "100%",
    minWidth: 0,
    anchorName: LAYER_ANCHOR,
    anchorScope: LAYER_ANCHOR,
  },
  // Undoes the browser's `[popover]` margin, inset and width.
  layer: {
    margin: 0,
    inset: "auto",
    width: "100%",
  },
  layerExpanded: {
    position: "fixed",
    positionAnchor: LAYER_ANCHOR,
    top: "anchor(top)",
    left: "anchor(left)",
    width: "anchor-size(width)",
    height: "auto",
    overflow: "visible",
  },
});

// Copied from Astryx 0.7.35 `Tokenizer/Tokenizer.tsx`.
const truncatedSizeStyles = stylex.create({
  sm: { height: sizeVars["--size-element-sm"] },
  md: { height: sizeVars["--size-element-md"] },
  lg: { height: sizeVars["--size-element-lg"] },
});

// Copied from Astryx 0.7.35 `Tokenizer/Tokenizer.tsx`.
const sizeStyles = stylex.create({
  sm: { minHeight: sizeVars["--size-element-sm"] },
  md: { minHeight: sizeVars["--size-element-md"] },
  lg: { minHeight: sizeVars["--size-element-lg"] },
});

// Copied from Astryx 0.7.35 `Tokenizer/Tokenizer.tsx`.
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

const CLEAR_WIDTH = "20px";
const STATUS_ICON_WIDTH = "1.25rem";

const { multiple: _multiple, ...propsFields } = searchPropsFields;

/**
 * The kit's `ComboboxProps` without `multiple`, which is always on, and
 * `open` and `inputValue`, which the field holds. An item takes an `icon` and
 * a `description` too, and `search` turns on a search the app answers.
 */
export const TokenizerProps = Schema.Struct(propsFields);
export type TokenizerProps = typeof TokenizerProps.Type;

/** What the field emits. */
export { SearchEvents as TokenizerEvents } from "./searchCombobox.ts";
export { SearchAnswer, type SearchItem } from "./searchCombobox.ts";

export type TokenizerOverflowBehavior =
  | "none"
  | "unfocusedInline"
  | "unfocusedLayer";

const TokenizerMessage = UiSchema.TaggedEnum({
  MeasuredEndContent: { width: Schema.Number },
  MovedFocus: { isInside: Schema.Boolean },
});

const HeldTokenizer = Html.component({
  name: "AstryxTokenizer",
  model: Schema.Struct({
    endContentWidth: Schema.Number,
    hasFocus: Schema.Boolean,
  }),
  message: TokenizerMessage,
  restore: false,
}).make({
  init: () => ({ endContentWidth: 0, hasFocus: false }),
  update: {
    MeasuredEndContent: ($, { width }) => $.evolve({ endContentWidth: width }),
    MovedFocus: ($, { isInside }) => $.evolve({ hasFocus: isInside }),
  },
  parts: (p, model) => ({
    hasFocus: model.hasFocus,
    box: p.part("div", (b) =>
      b
        .on("focusin", TokenizerMessage.MovedFocus({ isInside: true }))
        .on("focusout", ({ within }) =>
          within ? undefined : TokenizerMessage.MovedFocus({ isInside: false }),
        ),
    ),
    endContentWidth: model.endContentWidth,
    endContent: p.part("div", (b) =>
      // The box's own press would open the list.
      b
        .on("mousedown", () => undefined)
        .onMount(
          HtmlMount.Size().pipe(
            Mount.map(({ width }) =>
              TokenizerMessage.MeasuredEndContent({ width }),
            ),
          ),
        ),
    ),
  }),
});

const COUNT = new Intl.NumberFormat(LOCALE);

/** The props that draw the field, with Astryx's names and values. */
export interface TokenizerLookProps<M> extends FieldLookProps {
  /** Auto opens a sheet on compact touch screens. The default is popover. */
  readonly presentation?: Presentation | undefined;
  readonly labelTooltip?: string | undefined;
  readonly disabledMessage?: string | undefined;

  /** `md` by default. */
  readonly size?: TokenizerSize | undefined;
  /** A glyph, or a registered name, before the tokens. */
  readonly startIcon?: Glyph | IconName | undefined;
  /**
   * Drawn at the field's end, before the clear button; the tokens and the
   * text keep clear of it. A control in it handles its own presses.
   */
  readonly endContent?: View.Input<M>;
  /** A button that removes every token. */
  readonly hasClear?: boolean | undefined;
  /** The list's text when nothing matches; "No results found" by default. */
  readonly emptySearchText?: string | undefined;
  /** Focuses the input once it is drawn. */
  readonly hasAutoFocus?: boolean | undefined;
  /** The list's width in pixels; it is never narrower than the field. */
  readonly menuWidth?: number | undefined;
  /** The text the field first shows, with its matches. */
  readonly openingQuery?: string | undefined;
  /** Draws an item in the list in place of its label. */
  readonly renderItem?: ((item: SearchItem) => View.Input<M>) | undefined;
  /**
   * Text above and below the list. Put no controls in it: the arrow keys reach
   * only the list's items.
   */
  readonly menu?: TypeaheadMenu<M> | undefined;
  /**
   * Folds the tokens past one row behind "+N more" until focus; `none`, the
   * default, wraps them. Focus unfolds them in place, or over what is below
   * with `unfocusedLayer`. In an `InputGroup` both unfold in place.
   */
  readonly tokenOverflowBehavior?: TokenizerOverflowBehavior | undefined;
  /**
   * Draws a pick in place of its plain `Token`, such as one with a `color`.
   * `token` is the props of that plain one, its remove button included.
   */
  readonly renderToken?:
    | ((item: KitCombobox.ComboboxItem, token: TokenProps<M>) => View.Input<M>)
    | undefined;
}

export interface TokenizerOptions<M> extends TokenizerLookProps<M> {
  /** Names the instance under its parent; two fields there each need one. */
  readonly key?: string | undefined;
  /**
   * The kit's props, `multiple`, `open` and `inputValue` aside, and `Field`'s
   * `invalid`. `limit` is 10 and `autoHighlight` true by default.
   */
  readonly props: TokenizerProps & { readonly invalid?: boolean | undefined };
  /** The caller's `h.input`, to stack a part on it. */
  readonly element?: Input.InputElement<M> | undefined;
  /**
   * The kit's `Picked` and `RequestedInputValue`, `ChangedOpen` as the list
   * opens and closes, and with `props.search` the `Queried` to answer.
   */
  readonly onEmit?: SearchOnEmit<M> | undefined;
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
      "The kit's `props.items`, which its `contains` matcher filters, or `props.search`, which the app answers; props hold no functions.",
  },
  value: { rule: "kit-owns-it", reason: "The kit's `props.value`." },
  onChange: { rule: "kit-owns-it", reason: "The kit's `Picked`." },
  onChangeQuery: {
    rule: "kit-owns-it",
    reason: "The kit's `RequestedInputValue`.",
  },
  placeholder: {
    rule: "kit-owns-it",
    reason: "The kit's `props.placeholder`.",
  },
  hasEntriesOnFocus: {
    rule: "kit-owns-it",
    reason:
      "The kit opens the list on a press, an arrow key or typing; `props.openOnInputClick` turns the press off.",
  },
  minQueryLength: {
    rule: "kit-owns-it",
    reason:
      "The kit opens the list at any length of text; the app answers a short `Queried` with no items.",
  },
  maxMenuItems: { rule: "kit-owns-it", reason: "The kit's `props.limit`." },
  maxEntries: {
    rule: "kit-owns-it",
    reason:
      "The app stores the kit's `Picked` or refuses it, and says why with `props.invalid` and `error`.",
  },
  hasCreate: {
    rule: "kit-owns-it",
    reason:
      "The app adds the new item to the kit's `props.items` and reads it from `Picked`.",
  },
  isDisabled: {
    rule: "kit-owns-it",
    reason: "The kit's and `Field`'s `props.disabled`.",
  },
  htmlName: { rule: "kit-owns-it", reason: "The kit's `props.name`." },
  handleRef: sharedOmissions.ref,
  debounceMs: {
    rule: "kit-owns-it",
    reason: "`props.search.debounceMs`, beside the search it delays.",
  },
  onOpenChange: {
    rule: "kit-owns-it",
    reason: "The `ChangedOpen` event.",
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

const tokenizer = <M>(
  h: Html.H<M>,
  options: TokenizerOptions<M>,
  tracksPresentation?: boolean,
  drawer?: Component.Headless.Parts<typeof ChoiceDrawer>,
) => {
  const group = options.inputGroup;
  const isInGroup = group !== undefined;
  const size = options.size ?? group?.size ?? "md";
  const { invalid: _invalid, ...props } = options.props;
  return TextField(h, {
    id: "tokenizer",
    key: options.key,
    disabledMessage: options.disabledMessage,
    look: options,
    props: options.props,
    error: options.error,
    inputGroup: group,
    control: ({
      control,
      status,
      isAttached,
      isDisabled,
      isRequired,
      describedBy,
      name,
      boxXstyle,
    }) =>
      HeldTokenizer(h, {
        key: options.key,
        view: (held) =>
          SearchCombobox(h, {
            props: {
              align: "start",
              sideOffset: 4,
              limit: 10,
              autoHighlight: true,
              ...props,
              ...(drawer !== undefined && {
                inline: true,
                preserveOnEscape: true,
                isShown: drawer.open,
                form: undefined,
                name: undefined,
                autoComplete: undefined,
              }),
              tracksPresentation,
              collisionPadding: layerGutter(scopeOf(h), props.collisionPadding),
              multiple: true,
              disabled: isDisabled,
              required: drawer === undefined && (props.required ?? isRequired),
              openingQuery:
                options.openingQuery === "" ? undefined : options.openingQuery,
              ungrouped: "first",
            },
            onEmit: everySearchEvent(options.onEmit),
            view: (combobox) => {
              const { selectedItems, isBusy } = combobox;
              const hasTokens = selectedItems.length > 0;
              const overflow = options.tokenOverflowBehavior ?? "none";
              const isLayer = overflow === "unfocusedLayer" && !isInGroup;
              const isTruncated =
                overflow !== "none" && hasTokens && !held.hasFocus;
              const isLocked = isDisabled || combobox.readOnly;
              const clear =
                options.hasClear === true && !isLocked
                  ? combobox.clear({ element: elementOf(h, "button") })
                  : undefined;
              const statusIcon = attachedStatusIcon(h, status, isAttached);
              const hasSpinnerRoom =
                hasTokens && !isDisabled && !(isLayer && isTruncated);
              const hasEndContent = isRenderable(options.endContent);
              const lane = [
                (hasSpinnerRoom || isBusy) && SPINNER_WIDTH,
                hasEndContent && `${String(held.endContentWidth)}px`,
                clear !== undefined && CLEAR_WIDTH,
                statusIcon !== false && STATUS_ICON_WIDTH,
              ].filter((width) => width !== false);
              // Astryx measures the lane; only `endContent` has no fixed width.
              const reserve =
                lane.length === 0
                  ? undefined
                  : `calc(${END_LANE_INSET} + ${lane.join(" + ")} + ${String(lane.length - 1)} * ${spacingVars["--spacing-2"]})`;
              const tokenOf = (item: KitCombobox.ComboboxItem) => {
                const token: TokenProps<M> = {
                  label: item.label,
                  size,
                  isDisabled,
                  removeElement: isLocked
                    ? undefined
                    : combobox.chipRemove({
                        element: elementOf(h, "button"),
                        value: item.value,
                      }),
                };
                return withStyleX(
                  combobox.chip({
                    element: elementOf(h, "div"),
                    value: item.value,
                  }),
                  [styles.token, focusOutlineStyles.focusVisible],
                ).children(
                  options.renderToken === undefined
                    ? Token(h, token)
                    : options.renderToken(item, token),
                );
              };
              const tokens =
                overflow === "none"
                  ? selectedItems.map(tokenOf)
                  : [
                      // One list in both states, so no token remounts.
                      OverflowList(
                        h,
                        {
                          key: `${options.key ?? options.label}-tokens`,
                          gap: 1,
                          behavior: "observeParent",
                          keepsUsedItems: false,
                          minVisibleItems: isTruncated
                            ? 0
                            : selectedItems.length,
                          overflowRenderer: (hidden) =>
                            withStyleX(
                              elementOf(h, "span"),
                              styles.overflowText,
                            ).children(`+${COUNT.format(hidden.length)} more`),
                          xstyle: isTruncated
                            ? undefined
                            : portStyles.unfoldedList,
                        },
                        selectedItems.map((item) => ({
                          value: item.value,
                          content: tokenOf(item),
                        })),
                      ),
                    ];
              const input = withStyleX(
                combobox.input(control(options.element ?? h.input)),
                [
                  typeaheadInputStyles.input,
                  isDisabled && typeaheadInputStyles.disabled,
                  drawer === undefined
                    ? isTruncated
                      ? portStyles.inputTruncated
                      : hasTokens
                        ? isInGroup
                          ? styles.inGroupInput
                          : styles.inputCompact
                        : styles.inputReserve
                    : portStyles.sheetInput,
                ],
              )
                // A space keeps `:placeholder-shown` beside tokens, as Astryx's.
                .attr("placeholder", hasTokens ? " " : props.placeholder)
                .attr("enterkeyhint", "search")
                .attr(
                  "autofocus",
                  options.hasAutoFocus === true ? "" : undefined,
                )
                .attr("aria-label", name)
                .attr("aria-describedby", describedBy)
                .attr("aria-busy", isBusy ? "true" : undefined)
                .attr(
                  "aria-expanded",
                  drawer !== undefined ||
                    (combobox.open && hasPopupContent(combobox, options))
                    ? "true"
                    : "false",
                );
              const trigger =
                drawer === undefined
                  ? input
                  : withStyleX(
                      sheetButtonTrigger(
                        drawer.sheet.trigger,
                        isLocked,
                      )({
                        element: control(
                          h.button
                            .attr("aria-label", name)
                            .attr("aria-describedby", describedBy),
                        ),
                      }),
                      [
                        typeaheadInputStyles.input,
                        hasTokens ? styles.inputCompact : styles.inputReserve,
                      ],
                    ).children(props.placeholder ?? "Add an option");
              const resultOptions = {
                size,
                emptySearchText: options.emptySearchText,
                menuWidth: options.menuWidth,
                renderItem: options.renderItem,
                menu: options.menu,
                inline: drawer !== undefined,
              };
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
                withStyleX(
                  combobox.chips(elementOf(h, "div")),
                  isTruncated ? portStyles.truncatedChips : portStyles.chips,
                )
                  .attr("aria-label", options.label)
                  .children(...tokens, trigger),
              ];
              const element = held.box(elementOf(h, "div"));
              const isExpandedLayer = isLayer && held.hasFocus;
              const box = withStyleX(
                withThemeProps(
                  combobox.inputGroup(
                    isLayer
                      ? element.popover("manual", isExpandedLayer)
                      : element,
                  ),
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
                  statusBoxStyles(status, isDisabled),
                  isInGroup && styles.inGroupWrapper,
                  isTruncated && [
                    styles.truncatedWrapper,
                    truncatedSizeStyles[size],
                  ],
                  isLayer && portStyles.layer,
                  isExpandedLayer && portStyles.layerExpanded,
                  boxXstyle,
                  options.controlXstyle,
                ],
                reserve === undefined || isInGroup
                  ? {}
                  : { [END_LANE_RESERVE_VAR]: reserve },
              )
                .attr("aria-label", options.label)
                .children(
                  isInGroup
                    ? withStyleX(
                        elementOf(h, "div"),
                        styles.inGroupTrack,
                      ).children(
                        withStyleX(elementOf(h, "div"), [
                          styles.inGroupTrackContent,
                          isTruncated && styles.inGroupTrackContentTruncated,
                        ]).children(...row),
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
                      isBusy
                        ? searchSpinner(h)
                        : hasSpinnerRoom &&
                            withStyleX(
                              elementOf(h, "span"),
                              portStyles.spinnerRoom,
                            ),
                      hasEndContent &&
                        withStyleX(
                          held.endContent(elementOf(h, "div")),
                          portStyles.endContent,
                        ).children(options.endContent),
                      clear !== undefined && clearButton(h, "Clear all", clear),
                      statusIcon,
                    ),
                  drawer === undefined
                    ? typeaheadPopup(h, combobox, resultOptions)
                    : [
                        ...choiceForm(
                          h,
                          selectedItems,
                          props,
                          isDisabled,
                          props.required ?? isRequired,
                          drawer.formControl,
                        ),
                        bottomSheetView(
                          h,
                          {
                            label: options.label,
                            props: { open: drawer.open },
                            height: "capped",
                          },
                          drawer.sheet,
                          (sheet) => [
                            sheet.initialFocus(input),
                            typeaheadPopup(h, combobox, resultOptions),
                            Button(h, {
                              label: "Done",
                              element: sheet.close(h.button),
                            }),
                          ],
                        ),
                      ],
                );
              return isLayer
                ? withStyleX(elementOf(h, "div"), [
                    portStyles.layerSpace,
                    truncatedSizeStyles[size],
                  ]).children(box)
                : box;
            },
          }),
      }),
  });
};

/**
 * A labelled multi-select with Astryx's look: the label, the description
 * when there is one, the bordered box with a token per pick, the input and
 * the clear button, the message box, and the list of matches. A view
 * that draws several gives each a `key`.
 */
export const Tokenizer = <M>(h: Html.H<M>, options: TokenizerOptions<M>) => {
  const presentation = options.presentation ?? "popover";
  if (presentation === "popover" || options.props.readOnly === true)
    return tokenizer(h, options);
  const initiallyOpen =
    options.openingQuery !== undefined && options.openingQuery !== "";
  const onEmit = everySearchEvent(options.onEmit);
  return popupPresentation(
    h,
    options.key,
    { presentation, initiallyOpen, waitForSheet: true },
    (surface, keepOpeningQuery) => {
      const current = {
        ...options,
        openingQuery: keepOpeningQuery ? options.openingQuery : undefined,
      };
      return surface === "sheet"
        ? ChoiceDrawer(h, {
            key: options.key,
            onEmit: (event) =>
              typeof onEmit === "function"
                ? onEmit(event)
                : onEmit?.ChangedOpen(event),
            view: (drawer) => tokenizer(h, current, false, drawer),
          })
        : tokenizer(h, current, true);
    },
  );
};
