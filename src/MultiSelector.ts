// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `MultiSelector`: the kit's `Select` with `multiple`, or with
 * `hasSearch` the kit's `Combobox` with `multiple` and `inputInPopup`, inside
 * `fieldParts.ts`'s field, with the look of Astryx 0.7.35
 * `MultiSelector/MultiSelector.tsx`, `Field/inputStyles.stylex.ts` and
 * `Popover/usePopover.tsx`. `selectorParts.ts` holds what it shares with
 * `Selector`. Each row draws `CheckboxInput`'s box, inert, and a badge is a
 * `Badge`.
 *
 * The behavior is the kit's, as `effect/ui/kit/Select` and
 * `effect/ui/kit/Combobox` document it. The port holds only whether the list
 * shows and the search's text, which it passes on.
 *
 * Differs: an option's `action` is data, and the list is then the kit's
 * `Combobox` with `grid`, which reaches it with ArrowRight. The kit's `Select`
 * has no grid, so such a list always has the search row, and a press on an
 * action clears its text, as a pick does.
 *
 * Left out: `statusVariant: 'tooltip'`, which hides the
 * status message behind hover and focus; use `attached` or `detached` (#146).
 */

import { layerAnimations } from "@astryxdesign/core/Layer/layerAnimations.stylex";
import { layerTextReset } from "@astryxdesign/core/Layer/layerTextReset.stylex";
import {
  borderVars,
  colorVars,
  focusVars,
  fontWeightVars,
  radiusVars,
  sizeVars,
  spacingVars,
  typeScaleVars,
  typographyVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { interactionOverlayStyles } from "@astryxdesign/core/utils/interactionOverlay.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Schema from "effect/Schema";
import type * as Component from "effect/ui/Component";
import type * as Html from "effect/ui/html/Html";
import * as Checkbox from "effect/ui/kit/Checkbox";
import type * as KitCombobox from "effect/ui/kit/Combobox";

import { Badge } from "./Badge.ts";
import { bottomSheetView, sheetButtonTrigger } from "./BottomSheet.ts";
import { Button } from "./Button.ts";
import { checkboxBox } from "./CheckboxInput.ts";
import { ChoiceDrawer, choiceForm } from "./choiceDrawer.ts";
import { clearButton } from "./clearButton.ts";
import { Divider } from "./Divider.ts";
import {
  type FieldLookProps,
  type FieldStatusType,
  resolveOptionality,
  statusBoxStyles,
  TextField,
  wrapperStyles,
} from "./fieldParts.ts";
import type { Glyph } from "./glyph.ts";
import { Icon } from "./Icon.ts";
import { IconButton } from "./IconButton.ts";
import type { IconName } from "./icons.ts";
import type { InputGroupMember } from "./inputGroupMember.ts";
import {
  elementOf,
  layerGutter,
  type OmittedProps,
  sharedOmissions,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { LOCALE } from "./locale.ts";
import { popoverPositionerStyles, popoverStyles } from "./Popover.ts";
import { popupPresentation, type Presentation } from "./popupPresentation.ts";
import { PRESS_ACTION, PRESSABLE } from "./pressFeedback.ts";
import { scopeOf } from "./scope.ts";
import { SearchIcon } from "./searchCombobox.ts";
import {
  actionedValues,
  actionItemValue,
  everyEvent,
  type HeldSelectorParts,
  kitItemsOf,
  makeHeldSelector,
  type MultiSelectorEvent,
  optionsOf,
  selectorBoxStyles,
  selectorHighlight,
  selectorIndicator,
  selectorListStyles,
  type SelectorOnEmit,
  selectorOpenStyles,
  selectorPropsFields,
  selectorRows,
  selectorSearchPanel,
  selectorSurfaceStyles,
} from "./selectorParts.ts";
import { Spinner } from "./Spinner.ts";
import { cutTextDirection } from "./textDirection.ts";

export type MultiSelectorSize = "sm" | "md" | "lg";
export type MultiSelectorVariant = "input" | "secondary" | "ghost";
export type MultiSelectorTriggerDisplay = "count" | "labels" | "badges";
export type MultiSelectorIndicatorPosition = "start" | "end";
export type MultiSelectorStatusType = FieldStatusType;

/** A button at the end of an option's row; a press emits `PressedAction`. */
export const MultiSelectorAction = Schema.Struct({
  /** Names the button, the option included, such as "Edit Wool". */
  label: Schema.String,
  icon: SearchIcon,
});
export type MultiSelectorAction = typeof MultiSelectorAction.Type;

/**
 * One option: the value it selects, the label drawn and searched (the value
 * when left out), whether it can be picked, and a button beside it, which
 * works on a disabled option too.
 */
export const MultiSelectorOptionData = Schema.Struct({
  value: Schema.String,
  label: Schema.optional(Schema.String),
  disabled: Schema.optional(Schema.Boolean),
  action: Schema.optional(MultiSelectorAction),
});
export type MultiSelectorOptionData = typeof MultiSelectorOptionData.Type;

/** A line between two runs of options. */
export const MultiSelectorDivider = Schema.Struct({
  type: Schema.Literal("divider"),
});

/** A group of options under an optional heading. */
export const MultiSelectorSection = Schema.Struct({
  type: Schema.Literal("section"),
  title: Schema.optional(Schema.String),
  options: Schema.Array(MultiSelectorOptionData),
});

/** What `options` lists: a plain value, an option, a divider or a section. */
export const MultiSelectorOption = Schema.Union([
  Schema.String,
  MultiSelectorOptionData,
  MultiSelectorDivider,
  MultiSelectorSection,
]);
export type MultiSelectorOption = typeof MultiSelectorOption.Type;

// Copied from Astryx 0.7.35 `MultiSelector/MultiSelector.tsx`. `trigger`
// adds the `::after` that carries a press on the box to the button.
const styles = stylex.create({
  box: {
    position: "relative",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacingVars["--spacing-2"],
    width: "100%",
    paddingBlock: spacingVars["--spacing-2"],
    paddingInline: spacingVars["--spacing-3"],
    fontFamily: typographyVars["--font-family-body"],
    fontSize: typeScaleVars["--text-label-size"],
    lineHeight: typeScaleVars["--text-label-leading"],
    color: colorVars["--color-text-primary"],
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
  },
  trigger: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacingVars["--spacing-2"],
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    padding: 0,
    margin: 0,
    borderWidth: 0,
    borderStyle: "none",
    backgroundColor: "transparent",
    fontFamily: "inherit",
    fontSize: "inherit",
    lineHeight: "inherit",
    color: "inherit",
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    outline: "none",
    borderRadius: radiusVars["--radius-element"],
    "::after": {
      content: '""',
      position: "absolute",
      inset: 0,
    },
  },
  placeholder: {
    color: colorVars["--color-text-secondary"],
  },
  // Copied from Astryx 0.7.35 `MultiSelector/MultiSelector.tsx`'s
  // `triggerInGroup`: in a group the row is the height.
  inGroup: {
    paddingBlock: 0,
  },
  content: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-1"],
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    overflow: "hidden",
  },
  isolate: {
    unicodeBidi: "isolate",
  },
  text: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  badges: {
    display: "flex",
    flexWrap: "wrap",
    gap: spacingVars["--spacing-1"],
    alignItems: "center",
  },
  overflow: {
    flexShrink: 0,
    fontSize: typeScaleVars["--text-label-size"],
    lineHeight: typeScaleVars["--text-label-leading"],
    color: colorVars["--color-text-secondary"],
    fontWeight: fontWeightVars["--font-weight-medium"],
  },
  dropdown: {
    boxSizing: "border-box",
    minHeight: 0,
    maxHeight: "min(300px, var(--available-height))",
    overflowY: "auto",
    padding: spacingVars["--spacing-1"],
  },
  listbox: {
    outline: "none",
  },
  item: {
    boxSizing: "border-box",
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-2"],
    width: "100%",
    borderRadius: radiusVars["--radius-element"],
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    fontFamily: typographyVars["--font-family-body"],
    fontSize: typeScaleVars["--text-label-size"],
    lineHeight: typeScaleVars["--text-label-leading"],
    fontWeight: fontWeightVars["--font-weight-medium"],
    color: colorVars["--color-text-primary"],
    backgroundColor: "transparent",
    borderWidth: 0,
    borderStyle: "none",
    outlineStyle: "none",
  },
  itemDisabled: {
    opacity: 0.5,
    color: colorVars["--color-text-disabled"],
    cursor: "default",
  },
  checkbox: {
    pointerEvents: "none",
    display: "flex",
    flexShrink: 0,
  },
  checkboxEnd: {
    marginInlineStart: "auto",
  },
  itemLabel: {
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  optionCell: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-2"],
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0,
    alignSelf: "stretch",
  },
  actionCell: {
    display: "flex",
    alignItems: "center",
    flexShrink: 0,
    borderRadius: radiusVars["--radius-element"],
  },
  actionCellActive: {
    outlineWidth: focusVars["--focus-outline-width"],
    outlineStyle: focusVars["--focus-outline-style"],
    outlineColor: focusVars["--focus-outline-color"],
    outlineOffset: focusVars["--focus-outline-offset"],
  },
});

// Copied from Astryx 0.7.35 `MultiSelector/MultiSelector.tsx`.
const itemSizeStyles = stylex.create({
  sm: {
    padding: spacingVars["--spacing-1"],
  },
  md: {
    paddingBlock: spacingVars["--spacing-1-5"],
    paddingInline: spacingVars["--spacing-2"],
  },
  lg: {
    padding: spacingVars["--spacing-2"],
  },
});

const BORDERS = `2 * ${borderVars["--border-width"]}`;
const lineBox = (size: string) =>
  `max(min(${spacingVars["--spacing-5"]}, max(${size} - ${BORDERS}, 1.5em)), 20px, 1rem)`;
const row = (size: string) => ({
  height: `max(${size}, ${lineBox(size)} + ${BORDERS})`,
  lineHeight: lineBox(size),
  paddingBlock: `calc((${size} - ${lineBox(size)} - ${BORDERS}) / 2)`,
});

// Copied from Astryx 0.7.35 `Field/inputStyles.stylex.ts`: its
// `selectorTriggerRowStyles` and `selectorTriggerLineBoxStyles`.
const rowStyles = stylex.create({
  sm: row(sizeVars["--size-element-sm"]),
  md: row(sizeVars["--size-element-md"]),
  lg: row(sizeVars["--size-element-lg"]),
  // `selectorTriggerUncappedLineBoxStyles`, for the borderless variants.
  uncapped: {
    lineHeight: `max(${spacingVars["--spacing-5"]}, 20px, 1rem)`,
  },
});

/**
 * The props the kit's `Select` and `Combobox` share, without `multiple`,
 * which is always on, `open`, which the selector holds, and `items`, which
 * `options` lists. With `hasSearch`, also the combobox's `autoHighlight`
 * and `filter`.
 */
export const MultiSelectorProps = Schema.Struct(selectorPropsFields);
export type MultiSelectorProps = typeof MultiSelectorProps.Type;

/**
 * The kit's `Picked`, with a search row its `RequestedInputValue`,
 * `ChangedOpen` as the list opens and closes, and `PressedAction`.
 */
export { MultiSelectorEvents } from "./selectorParts.ts";

const HeldMultiSelector = makeHeldSelector("AstryxMultiSelector", true);

/** The props that draw the field and its list, with Astryx's names and values. */
export interface MultiSelectorLookProps extends FieldLookProps {
  /** Auto opens a sheet on compact touch screens. The default is popover. */
  readonly presentation?: Presentation | undefined;
  readonly labelTooltip?: string | undefined;
  readonly disabledMessage?: string | undefined;

  /** The values to pick from, with dividers and sections between them. */
  readonly options: readonly MultiSelectorOption[];
  /** The box's text while nothing is selected; "Select…" by default. */
  readonly placeholder?: string | undefined;
  /** `md` by default. */
  readonly size?: MultiSelectorSize | undefined;
  /** The box's look; `input`, the bordered field, by default. */
  readonly variant?: MultiSelectorVariant | undefined;
  /** The selection as a count, its labels, or badges; `count` by default. */
  readonly triggerDisplay?: MultiSelectorTriggerDisplay | undefined;
  /** The box's text for `count` and `labels`, from the selected options. */
  readonly formatValue?:
    | ((
        items: readonly { readonly value: string; readonly label: string }[],
      ) => string)
    | undefined;
  /** The most badges drawn before "+N"; 3 by default. */
  readonly maxBadges?: number | undefined;
  /**
   * A search field at the top of the list, which filters it. Always on when an
   * option has an `action`.
   */
  readonly hasSearch?: boolean | undefined;
  /** The search field's placeholder; "Search…" by default. */
  readonly searchPlaceholder?: string | undefined;
  /** The list's text with no options; "No options" by default. */
  readonly emptyText?: string | undefined;
  /** The list's text when the search matches nothing; "No results found" by default. */
  readonly emptySearchText?: string | undefined;
  /** The row edge that carries the checkbox; `start` by default. */
  readonly indicatorPosition?: MultiSelectorIndicatorPosition | undefined;
  /** A glyph, or a registered name, before the selection. */
  readonly startIcon?: Glyph | IconName | undefined;
  /** A spinner in the box. */
  readonly isLoading?: boolean | undefined;
  /** A button in the box that clears the selection. */
  readonly hasClear?: boolean | undefined;
  /** Shows the list from the start, unless disabled or read-only. */
  readonly isDefaultOpen?: boolean | undefined;
}

export interface MultiSelectorOptions<M> extends MultiSelectorLookProps {
  /** Names the instance under its parent; two selectors there each need one. */
  readonly key?: string | undefined;
  /**
   * The props the kit's `Select` and `Combobox` share, and `Field`'s
   * `invalid`.
   */
  readonly props: MultiSelectorProps & {
    readonly invalid?: boolean | undefined;
  };
  /**
   * The kit's `Picked`, with a search row its `RequestedInputValue`,
   * `ChangedOpen` as the list opens and closes, and `PressedAction`.
   */
  readonly onEmit?: SelectorOnEmit<M, MultiSelectorEvent> | undefined;
  /** The kit's error part while `props.invalid`; "Invalid value", hidden, when left out. */
  readonly error?: string | undefined;
  /**
   * The `InputGroup` the selector sits in, which its members callback hands
   * over. The group then draws the label, description and message, and the
   * selector draws only its box and popup, joined to its neighbours.
   */
  readonly inputGroup?: InputGroupMember | undefined;
}

export const MultiSelectorOmittedProps = {
  value: {
    rule: "kit-owns-it",
    reason: "The kit's `props.value`.",
  },
  onChange: { rule: "kit-owns-it", reason: "The kit's `Picked`." },
  hasSelectAll: {
    rule: "kit-owns-it",
    reason:
      "A pick in the kit toggles one value; the app draws its own button that selects every value.",
  },
  selectAllLabel: {
    rule: "kit-owns-it",
    reason: "The label of the app's own button; see `hasSelectAll`.",
  },
  hasCreate: {
    rule: "kit-owns-it",
    reason:
      "The app adds the new option to `options` on the kit's `RequestedInputValue` and reads it from `Picked`.",
  },
  changeAction: {
    rule: "react-runtime",
    reason:
      "An async handler whose promise drives the pending state; `Picked` sends a message.",
  },
  isDisabled: {
    rule: "kit-owns-it",
    reason: "The kit's and `Field`'s `props.disabled`.",
  },
  isReadOnly: { rule: "kit-owns-it", reason: "The kit's `props.readOnly`." },
  htmlName: { rule: "kit-owns-it", reason: "The kit's `props.name`." },
  renderOption: {
    rule: "react-runtime",
    reason: "A React render function; an option draws its `label`.",
  },
  renderTrigger: {
    rule: "react-runtime",
    reason: "A React render function for the control the list hangs off.",
  },
  handleRef: sharedOmissions.ref,
  onOpenChange: {
    rule: "kit-owns-it",
    reason: "The `ChangedOpen` event.",
  },
  onClick: {
    rule: "kit-owns-it",
    reason: "The kit's trigger handles the press; the caller has `Picked`.",
  },
  onFocus: {
    rule: "kit-owns-it",
    reason: "The kit's `Field` tracks focus.",
  },
  onKeyDown: {
    rule: "kit-owns-it",
    reason: "The kit's trigger owns its keyboard.",
  },
  ref: sharedOmissions.ref,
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

const LIST = new Intl.ListFormat(LOCALE, {
  type: "conjunction",
  style: "narrow",
});

/** The box's contents: the placeholder, a count, the labels, or badges. */
const display = <M>(
  h: Html.H<M>,
  options: MultiSelectorOptions<M>,
  selected: readonly { readonly value: string; readonly label: string }[],
) => {
  const text = (content: string) =>
    withStyleX(elementOf(h, "span"), styles.text).children(content);
  if (selected.length === 0) return text(options.placeholder ?? "Select…");
  const labels = selected.map(({ label }) => label);
  switch (options.triggerDisplay ?? "count") {
    case "count": {
      return text(
        options.formatValue?.(selected) ??
          `${String(selected.length)} selected`,
      );
    }
    case "labels": {
      const formatted = options.formatValue?.(selected);
      if (formatted !== undefined) return text(formatted);
      const shown = labels.slice(0, 3);
      const rest = labels.length - shown.length;
      // Each item isolated, as Astryx's `isolatedText`: a label in its own
      // direction, the count in the locale's.
      let index = -1;
      return withStyleX(elementOf(h, "span"), styles.text).children(
        ...LIST.formatToParts(
          rest > 0 ? [...shown, `+${String(rest)}`] : shown,
        ).map((part) => {
          if (part.type !== "element") return part.value;
          index += 1;
          return withStyleX(elementOf(h, "span"), styles.isolate)
            .attr(
              "dir",
              index === shown.length || cutTextDirection(part.value) === "ltr"
                ? "ltr"
                : undefined,
            )
            .children(part.value);
        }),
      );
    }
    case "badges": {
      const shown = labels.slice(0, options.maxBadges ?? 3);
      const rest = labels.length - shown.length;
      return withStyleX(elementOf(h, "span"), styles.badges).children(
        ...shown.map((label) => Badge(h, { label, variant: "neutral" })),
        rest > 0 &&
          withStyleX(elementOf(h, "span"), styles.overflow).children(
            `+${String(rest)}`,
          ),
      );
    }
  }
};

const optionRow = <M>(
  h: Html.H<M>,
  options: MultiSelectorOptions<M>,
  parts: HeldSelectorParts,
  chosen: ReadonlySet<string>,
  item: KitCombobox.ComboboxItem,
  action: MultiSelectorAction | undefined,
) => {
  const size = options.size ?? "md";
  const isEnd = options.indicatorPosition === "end";
  const isSelected = chosen.has(item.value);
  const isDisabled = item.disabled === true;
  const checkbox = withStyleX(elementOf(h, "div"), [
    styles.checkbox,
    isEnd && styles.checkboxEnd,
  ])
    .attr("inert", "")
    .children(
      Checkbox.Checkbox(h, {
        key: `${options.key ?? options.label}-${item.value}`,
        props: { checked: isSelected, disabled: isDisabled },
        view: (box) =>
          checkboxBox(h, box, h.button, size === "lg" ? "md" : size),
      }),
    );
  const { row, isGrid } = parts;
  const own = parts.actions.get(actionItemValue(item.value));
  const isActionHighlighted =
    own !== undefined && parts.highlighted === own.value;
  const option = parts.item({
    element: elementOf(h, "div"),
    value: item.value,
  });
  const content = [
    !isEnd && checkbox,
    withStyleX(elementOf(h, "span"), styles.itemLabel).children(item.label),
    isEnd && checkbox,
  ];
  const actionCell = () => {
    const cell = withStyleX(elementOf(h, "div"), [
      styles.actionCell,
      isActionHighlighted &&
        parts.isSearchKeyHighlight &&
        styles.actionCellActive,
    ]);
    return (
      own === undefined
        ? cell.attr("role", "gridcell")
        : parts
            .item({ element: cell, value: own.value })
            .attr("aria-selected", undefined)
    ).children(
      action !== undefined &&
        IconButton(h, {
          label: action.label,
          icon: Icon(h, { icon: action.icon, size: "sm" }) ?? "",
          variant: "ghost",
          size: "sm",
        }).attr("tabindex", "-1"),
    );
  };
  return withStyleX(
    withThemeProps(
      isGrid && row !== undefined
        ? row(elementOf(h, "div").key(`row-${item.value}`))
        : option,
      "multi-selector-option",
      {
        size,
        highlighted:
          parts.highlighted === item.value || isActionHighlighted
            ? "highlighted"
            : undefined,
        selected: isSelected ? "selected" : undefined,
        disabled: isDisabled ? "disabled" : undefined,
      },
    ),
    [
      styles.item,
      itemSizeStyles[size],
      selectorHighlight(parts, item.value),
      isActionHighlighted && selectorListStyles.itemHighlighted,
      isDisabled && styles.itemDisabled,
    ],
  ).children(
    isGrid
      ? [withStyleX(option, styles.optionCell).children(content), actionCell()]
      : content,
  );
};

const multiSelector = <M>(
  h: Html.H<M>,
  options: MultiSelectorOptions<M>,
  tracksPresentation?: boolean,
  drawer?: Component.Headless.Parts<typeof ChoiceDrawer>,
) => {
  const group = options.inputGroup;
  const size = options.size ?? group?.size ?? "md";
  const variant = options.variant ?? "input";
  const isInput = variant === "input";
  const actioned = actionedValues(options.options);
  const hasSearch = options.hasSearch === true || actioned.length > 0;
  const onEmit = everyEvent(options.onEmit);
  const picked = typeof onEmit === "function" ? onEmit : onEmit?.Picked;
  const { invalid, ...props } = options.props;
  const { isRequired } = resolveOptionality(options);
  const items = kitItemsOf(options.options);
  const actions = new Map(
    optionsOf(options.options).map(({ value, action }) => [value, action]),
  );
  const labels = new Map(items.map(({ value, label }) => [value, label]));
  const selected = [props.value ?? []].flat().map((value) => ({
    value,
    label: labels.get(value) ?? value,
  }));
  const chosen = new Set(selected.map(({ value }) => value));
  return HeldMultiSelector(h, {
    key: options.key,
    props: {
      align: "start",
      sideOffset: 4,
      ...props,
      ...(drawer !== undefined && {
        name: undefined,
        form: undefined,
        autoComplete: undefined,
      }),
      collisionPadding: layerGutter(scopeOf(h), props.collisionPadding),
      disabled: props.disabled === true || group?.isDisabled === true,
      required: drawer === undefined && (props.required ?? isRequired),
      items,
      tracksPresentation,
      inline: drawer !== undefined,
      alignItemWithTrigger: false,
      hasSearch,
      hasClear: options.hasClear === true,
      isDefaultOpen: options.isDefaultOpen === true,
      actioned,
    },
    onEmit,
    view: (parts) =>
      TextField(h, {
        id: "multi-selector",
        key: options.key,
        disabledMessage: options.disabledMessage,
        // A borderless box keeps its message apart, as Astryx's does.
        look: {
          ...options,
          statusVariant:
            options.statusVariant ?? (isInput ? "attached" : "detached"),
        },
        props: { disabled: props.disabled, invalid },
        error: options.error,
        label:
          group === undefined ? parts.label(elementOf(h, "div")) : undefined,
        inputGroup: group,
        control: ({
          member,
          status,
          isAttached,
          isDisabled,
          describedBy,
          name,
          boxXstyle,
        }) => {
          const isReadOnly = parts.readOnly && !isDisabled;
          const clear =
            isDisabled || isReadOnly
              ? undefined
              : drawer === undefined
                ? parts.clear?.(elementOf(h, "button"))
                : options.hasClear === true && selected.length > 0
                  ? h.button
                      .attr("type", "button")
                      .on("click", () =>
                        picked?.({ _tag: "Picked", reason: "none", value: [] }),
                      )
                  : undefined;
          const choice = (item: MultiSelectorOptionData) =>
            withStyleX(elementOf(h, "label"), [
              styles.item,
              itemSizeStyles[size],
            ])
              .key(item.value)
              .children(
                h.input
                  .attrs({ type: "checkbox" })
                  .checked(chosen.has(item.value))
                  .disabled(isDisabled || item.disabled === true)
                  .on("change", () =>
                    picked?.({
                      _tag: "Picked",
                      reason: "item-press",
                      value: chosen.has(item.value)
                        ? selected
                            .filter(({ value }) => value !== item.value)
                            .map(({ value }) => value)
                        : [...selected.map(({ value }) => value), item.value],
                    }),
                  ),
                item.label,
              );
          const isOpen = drawer?.open ?? parts.open;
          const keepsFocusLook = isInput && !hasSearch && parts.open;
          const list = withStyleX(
            elementOf(h, "div"),
            styles.dropdown,
          ).children(
            withStyleX(
              parts.list(elementOf(h, "div").attr("aria-label", name)),
              styles.listbox,
            ).children(
              selectorRows(h, parts, {
                name: "multi-selector",
                listed: options.options,
                row: (item) =>
                  optionRow(
                    h,
                    options,
                    parts,
                    chosen,
                    item,
                    actions.get(item.value),
                  ),
                emptyText: options.emptyText ?? "No options",
                emptySearchText: options.emptySearchText ?? "No results found",
                isLoading: options.isLoading === true,
              }),
            ),
          );
          const popup = withStyleX(
            withThemeProps(
              parts.popup(elementOf(h, "div")),
              "multi-selector-popup",
              {},
            ),
            [
              popoverStyles.surface,
              selectorSurfaceStyles.surface,
              selectorSurfaceStyles.edge,
              layerAnimations.below,
            ],
          ).children(
            parts.input === undefined
              ? list
              : selectorSearchPanel(h, parts, {
                  name: "multi-selector",
                  placeholder: options.searchPlaceholder,
                  isLoading: options.isLoading === true,
                  list,
                }),
          );
          const trigger = withStyleX(
            drawer === undefined
              ? parts.trigger(
                  member(
                    h.button
                      .attr("aria-label", name)
                      .attr("aria-describedby", describedBy),
                  ),
                )
              : sheetButtonTrigger(
                  drawer.sheet.trigger,
                  isDisabled || isReadOnly,
                )({
                  element: member(
                    h.button
                      .attr("aria-label", name ?? options.label)
                      .attr("aria-describedby", describedBy),
                  ),
                }),
            [styles.trigger, isReadOnly && selectorBoxStyles.readOnly],
          )
            .attr(PRESS_ACTION, "")
            .children(
              withStyleX(elementOf(h, "span"), styles.content).children(
                display(h, options, selected),
              ),
            );
          return withStyleX(
            withThemeProps(elementOf(h, "div"), "multi-selector", {
              variant,
              size,
              status,
              disabled: isDisabled ? "disabled" : undefined,
              readonly: isReadOnly ? "readonly" : undefined,
            }),
            [
              wrapperStyles.base,
              styles.box,
              rowStyles[size],
              variant === "secondary" && selectorBoxStyles.secondary,
              variant === "ghost" && selectorBoxStyles.ghost,
              !isInput && rowStyles.uncapped,
              !isInput && interactionOverlayStyles.backgroundImage,
              !isInput && wrapperStyles.keyboardFocus,
              isDisabled && wrapperStyles.disabled,
              isReadOnly && selectorBoxStyles.readOnly,
              !isInput &&
                (isDisabled || isReadOnly) &&
                selectorBoxStyles.noOverlay,
              selected.length === 0 && styles.placeholder,
              keepsFocusLook && selectorOpenStyles.border,
              isInput && statusBoxStyles(status, isDisabled),
              keepsFocusLook && selectorOpenStyles.ring,
              group !== undefined && [styles.inGroup, rowStyles.uncapped],
              boxXstyle,
              options.controlXstyle,
            ],
          )
            .attr("id", parts.box)
            .attr(PRESSABLE, "")
            .children(
              options.startIcon !== undefined &&
                Icon(h, {
                  icon: options.startIcon,
                  size: "sm",
                  color: "secondary",
                }),
              trigger,
              drawer !== undefined &&
                choiceForm(
                  h,
                  selected,
                  props,
                  isDisabled,
                  props.required ?? isRequired,
                  drawer.formControl,
                ),
              options.isLoading === true &&
                Spinner(h, { size: "sm" }).attr("aria-hidden", "true"),
              clear !== undefined &&
                clearButton(h, `Clear all ${options.label}`, clear),
              selectorIndicator(h, {
                name: "multi-selector",
                status: isAttached ? status : undefined,
                isReadOnly,
                isOpen,
              }),
              drawer === undefined
                ? parts
                    .positioner(
                      withStyleX(elementOf(h, "div"), [
                        layerTextReset.reset,
                        popoverPositionerStyles.base,
                      ]),
                    )
                    .children(popup)
                : bottomSheetView(
                    h,
                    {
                      label: options.label,
                      props: { open: isOpen },
                      height: hasSearch ? "capped" : "hug",
                    },
                    drawer.sheet,
                    (sheet) => [
                      hasSearch
                        ? selectorSearchPanel(h, parts, {
                            name: "multi-selector",
                            placeholder: options.searchPlaceholder,
                            isLoading: options.isLoading === true,
                            list,
                          })
                        : h.div.children(
                            options.options.length === 0
                              ? (options.emptyText ?? "No options")
                              : options.options.map((listed, index) => {
                                  if (typeof listed === "string")
                                    return choice({
                                      value: listed,
                                      label: listed,
                                    });
                                  if (!("type" in listed))
                                    return choice(listed);
                                  return listed.type === "divider"
                                    ? Divider(h).key(`divider-${String(index)}`)
                                    : h.div
                                        .key(`section-${String(index)}`)
                                        .attrs({
                                          role: "group",
                                          "aria-label": listed.title,
                                        })
                                        .children(
                                          listed.title,
                                          listed.options.map(choice),
                                        );
                                }),
                          ),
                      Button(h, {
                        label: "Done",
                        element: sheet.close(h.button),
                      }),
                    ],
                  ),
            );
        },
      }),
  });
};

/**
 * A labelled multi-select with Astryx's look: the label, the description
 * when there is one, the box showing the selection, the message box, and the
 * popup of checkbox rows. The selector keeps whether its list is open, so a
 * view that draws several gives each a `key`.
 */
export const MultiSelector = <M>(
  h: Html.H<M>,
  options: MultiSelectorOptions<M>,
) => {
  const presentation = options.presentation ?? "popover";
  if (presentation === "popover" || options.props.readOnly === true)
    return multiSelector(h, options);
  const initiallyOpen =
    options.isDefaultOpen === true &&
    options.props.disabled !== true &&
    options.inputGroup?.isDisabled !== true;
  return popupPresentation(
    h,
    options.key,
    { presentation, initiallyOpen, waitForSheet: true },
    (surface, isDefaultOpen) =>
      surface === "sheet"
        ? ChoiceDrawer(h, {
            key: options.key,
            onEmit: (event) =>
              typeof options.onEmit === "function"
                ? options.onEmit(event)
                : options.onEmit?.ChangedOpen?.(event),
            view: (drawer) =>
              multiSelector(
                h,
                { ...options, isDefaultOpen: false },
                false,
                drawer,
              ),
          })
        : multiSelector(h, { ...options, isDefaultOpen }, true),
  );
};
