// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Selector` and `SelectorOption`, their look ported from Astryx
 * 0.7.35 `Selector/Selector.tsx`, `Selector/SelectorOption.tsx` and
 * `Popover/usePopover.tsx`, and drawn on the kit's `Select`, or with
 * `hasSearch` on its `Combobox` with `inputInPopup`. `fieldParts.ts` draws the
 * field around it, and `selectorParts.ts` holds what it shares with
 * `MultiSelector`.
 *
 * The behavior is the kit's, as `effect/ui/kit/Select` and
 * `effect/ui/kit/Combobox` document it. The port holds only whether the list
 * shows and the search's text, and grants the kit's requests for both.
 * Without a search the list opens over the trigger, unless `props.side`,
 * `props.alignItemWithTrigger` or a `LayerProvider`'s inset puts it beside.
 *
 * The kit's trigger is Astryx's bordered box, which in Astryx is a `<div>`
 * that opens the list around a borderless `<button>`. Unlike Astryx's, a
 * disabled trigger is natively `disabled`, as the kit makes it, so it leaves
 * the tab order, and a read-only one opens a list that can't change the value.
 * The kit moves focus to the highlighted option, where Astryx keeps it on the
 * trigger. Typing on a closed trigger picks the next match, with a search too,
 * where Astryx starts the search with it.
 *
 * `hasClear`'s button lies over the box, since a button can't hold a button.
 * While it shows, Delete and Backspace on the closed trigger clear too, as in
 * Astryx, except with a search.
 *
 * An option's `description` is text and its `icon` a glyph; `renderOption`
 * with a `SelectorOption` draws anything else.
 *
 * Left out: the announcement as `isLoading` starts;
 * `statusVariant: 'tooltip'`, which hides the status message behind hover and
 * focus; use `attached` or `detached` (#146).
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
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as HtmlCommand from "effect/ui/html/HtmlCommand";
import * as KitCombobox from "effect/ui/kit/Combobox";
import * as KitDrawer from "effect/ui/kit/Drawer";
import * as KitSelect from "effect/ui/kit/Select";
import * as UiSchema from "effect/ui/UiSchema";
import * as View from "effect/ui/View";

import { bottomSheetView, sheetButtonTrigger } from "./BottomSheet.ts";
import { clearButton } from "./clearButton.ts";
import {
  type FieldControl,
  type FieldLookProps,
  type FieldStatusType,
  resolveOptionality,
  statusBoxStyles,
  TextField,
  wrapperStyles,
} from "./fieldParts.ts";
import type { Glyph } from "./glyph.ts";
import { Icon } from "./Icon.ts";
import type { IconName } from "./icons.ts";
import { indicatorOf } from "./indicators.ts";
import type { InputGroupMember } from "./inputGroupMember.ts";
import {
  elementOf,
  type ElementOf,
  layerGutter,
  type OmittedProps,
  sharedOmissions,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { Item } from "./Item.ts";
import { popoverPositionerStyles, popoverStyles } from "./Popover.ts";
import {
  type NativePicker,
  popupPresentation,
  type Presentation,
  PresentationKey,
  presentationOpenChanged,
} from "./popupPresentation.ts";
import { PressFeedback } from "./pressFeedback.ts";
import { scopeOf } from "./scope.ts";
import {
  everyEvent,
  type HeldSelectorParts,
  kitItemsOf,
  makeHeldSelector,
  optionsOf,
  selectorBoxStyles,
  type SelectorEvent,
  SelectorEvents,
  selectorHighlight,
  selectorIndicator,
  type SelectorListed,
  type SelectorListedItem,
  type SelectorOnEmit,
  selectorOpenStyles,
  selectorPropsFields,
  selectorRows,
  selectorSearchPanel,
  selectorSurfaceStyles,
} from "./selectorParts.ts";
import { Spinner } from "./Spinner.ts";
import { visuallyHiddenStyles } from "./VisuallyHidden.ts";

export type SelectorSize = "sm" | "md" | "lg";
export type SelectorVariant = "input" | "secondary" | "ghost";
export type SelectorIndicatorPosition = "start" | "end";
export type SelectorStatusType = FieldStatusType;

const COARSE = "@media (pointer: coarse)";
const IOS = "@supports (-webkit-touch-callout: none)";

// Copied from Astryx 0.7.35 `Selector/Selector.tsx`. `box` is its
// `triggerContainer` with its `trigger`'s resets, since the box here is the
// kit's `<button>`.
const styles = stylex.create({
  box: {
    position: "relative",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacingVars["--spacing-2"],
    width: "100%",
    margin: 0,
    paddingBlock: spacingVars["--spacing-2"],
    paddingInline: spacingVars["--spacing-3"],
    fontFamily: typographyVars["--font-family-body"],
    fontSize: {
      default: typeScaleVars["--text-label-size"],
      [COARSE]: {
        [IOS]: `max(1rem, ${typeScaleVars["--text-label-size"]})`,
      },
    },
    color: colorVars["--color-text-primary"],
    textAlign: "start",
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
  },
  placeholder: {
    color: colorVars["--color-text-secondary"],
  },
  // Copied from Astryx 0.7.35 `Selector/Selector.tsx`'s `triggerInGroup` and
  // `Field/inputStyles.stylex.ts`'s `selectorTriggerUncappedLineBoxStyles`:
  // in a group the row is the height, so the box drops its floor and padding.
  inGroup: {
    minHeight: 0,
    paddingBlock: 0,
  },
  uncappedLine: {
    lineHeight: `max(${spacingVars["--spacing-5"]}, 20px, 1rem)`,
  },
  contentWidth: {
    width: "auto",
  },
  value: {
    flexGrow: 1,
    minWidth: 0,
    overflow: "hidden",
    textAlign: "start",
  },
  valueWithIcon: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-2"],
  },
  valueLabel: {
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  valueInGroup: {
    maxHeight: "100%",
  },
  dropdown: {
    boxSizing: "border-box",
    minHeight: 0,
    maxHeight: "min(300px, var(--available-height))",
    overflowY: "auto",
    outline: "none",
    padding: spacingVars["--spacing-1"],
  },
  inputListInset: {
    paddingInline: `calc(${spacingVars["--spacing-1"]} + ${borderVars["--border-width"]})`,
  },
  focusedBoxRing: {
    outlineWidth: {
      default: "0",
      ":focus-visible": focusVars["--focus-outline-width"],
    },
    outlineStyle: {
      default: "none",
      ":focus-visible": focusVars["--focus-outline-style"],
    },
    outlineColor: {
      default: null,
      ":focus-visible": focusVars["--focus-outline-color"],
    },
    outlineOffset: {
      default: "0",
      ":focus-visible": focusVars["--focus-outline-offset"],
    },
  },
  item: {
    boxSizing: "border-box",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacingVars["--spacing-2"],
    width: "100%",
    padding: spacingVars["--spacing-2"],
    borderRadius: radiusVars["--radius-element"],
    fontFamily: typographyVars["--font-family-body"],
    fontSize: typeScaleVars["--text-label-size"],
    lineHeight: typeScaleVars["--text-label-leading"],
    color: colorVars["--color-text-primary"],
    backgroundColor: "transparent",
    borderWidth: 0,
    borderStyle: "none",
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    textAlign: "start",
    outlineStyle: "none",
  },
  itemContent: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-2"],
    flex: 1,
    minWidth: 0,
  },
  itemMarkColumn: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    minWidth: "1rem",
  },
  itemSelected: {
    fontWeight: fontWeightVars["--font-weight-medium"],
  },
  itemDisabled: {
    opacity: 0.5,
    cursor: "default",
  },
});

const lineBox = (size: string) =>
  `max(min(${spacingVars["--spacing-5"]}, max(${size} - 2 * ${borderVars["--border-width"]}, 1.5em)), 20px, 1rem)`;

// Copied from Astryx 0.7.35 `Selector/Selector.tsx` and
// `Field/inputStyles.stylex.ts`: its `sizeStyles` and
// `selectorTriggerLineBoxStyles`.
const sizeStyles = stylex.create({
  sm: {
    minHeight: sizeVars["--size-element-sm"],
    lineHeight: lineBox(sizeVars["--size-element-sm"]),
    paddingBlock: `calc((${sizeVars["--size-element-sm"]} - ${lineBox(sizeVars["--size-element-sm"])} - 2 * ${borderVars["--border-width"]}) / 2)`,
  },
  md: {
    minHeight: sizeVars["--size-element-md"],
    lineHeight: lineBox(sizeVars["--size-element-md"]),
    paddingBlock: `calc((${sizeVars["--size-element-md"]} - ${lineBox(sizeVars["--size-element-md"])} - 2 * ${borderVars["--border-width"]}) / 2)`,
  },
  lg: {
    minHeight: sizeVars["--size-element-lg"],
    lineHeight: lineBox(sizeVars["--size-element-lg"]),
    paddingBlock: `calc((${sizeVars["--size-element-lg"]} - ${lineBox(sizeVars["--size-element-lg"])} - 2 * ${borderVars["--border-width"]}) / 2)`,
  },
});

// Copied from Astryx 0.7.35 `Selector/Selector.tsx`.
const itemSizeStyles = stylex.create({
  sm: {
    paddingBlock: spacingVars["--spacing-1"],
    paddingInline: spacingVars["--spacing-2"],
  },
  md: {
    paddingBlock: spacingVars["--spacing-1-5"],
  },
  lg: {},
});

// Copied from Astryx 0.7.35 `Selector/SelectorOption.tsx`.
const optionStyles = stylex.create({
  root: {
    paddingBlock: 0,
    paddingInline: 0,
    borderRadius: 0,
    minWidth: 0,
  },
  // The kit lays the selected option's center over the value's. Astryx's
  // list lands a border width higher, so the option's box reaches two border
  // widths lower than its content, which takes no room, and the kit lifts the
  // list by one.
  aligned: {
    paddingBlockEnd: `calc(2 * ${borderVars["--border-width"]})`,
    marginBlockEnd: `calc(-2 * ${borderVars["--border-width"]})`,
  },
});

// `button` sits before the box's 16px icon, and `room` keeps the value clear.
const clearStyles = stylex.create({
  wrapper: {
    position: "relative",
    boxSizing: "border-box",
    width: "100%",
  },
  wrapperWithoutBorder: {
    width: "auto",
  },
  boxWithoutBorder: {
    width: "100%",
  },
  boxInGroup: {
    height: "100%",
    borderRadius: "inherit",
  },
  room: {
    width: "20px",
    flexShrink: 0,
  },
  button: {
    position: "absolute",
    insetBlockStart: "50%",
    insetInlineEnd: `calc(${borderVars["--border-width"]} + ${spacingVars["--spacing-3"]} + 1rem + ${spacingVars["--spacing-2"]})`,
    zIndex: 2,
    display: "flex",
    transform: "translateY(-50%)",
  },
  buttonWithoutBorder: {
    insetInlineEnd: `calc(${spacingVars["--spacing-3"]} + 1rem + ${spacingVars["--spacing-2"]})`,
  },
});

const contentsStyles = stylex.create({
  contents: { display: "contents" },
});

/** One option of a `Selector`. */
export interface SelectorOptionData {
  readonly value: string;
  /** The text drawn, searched and typed to; the value when left out. */
  readonly label?: string | undefined;
  /** Text below the label. */
  readonly description?: string | undefined;
  /** A glyph, or a registered name, before the label, and in the box once picked. */
  readonly icon?: Glyph | IconName | undefined;
  readonly disabled?: boolean | undefined;
}

/** An option as `renderOption` and `renderValue` get it. */
export type SelectorItem = SelectorListedItem<SelectorOptionData>;

/**
 * The kit's `SelectProps` without `open`, which the select holds, `multiple`,
 * which is `MultiSelector`'s, and `items`, which `SelectorOptions` widens.
 * With `hasSearch`, also the combobox's `autoHighlight` and `filter`.
 */
export const SelectorProps = Schema.Struct({
  ...selectorPropsFields,
  placeholder: KitSelect.SelectProps.fields.placeholder,
  /** Has no effect inside a `LayerProvider`'s inset, where the list opens beside the trigger. */
  alignItemWithTrigger: KitSelect.SelectProps.fields.alignItemWithTrigger,
});
export type SelectorProps = typeof SelectorProps.Type;

export { SelectorEvents } from "./selectorParts.ts";

const HeldSelector = makeHeldSelector("AstryxSelector", false);

/** What `renderTrigger` draws with. */
export interface SelectorTriggerParts {
  /** Whether the list shows. */
  readonly open: boolean;
  /** The picked option. */
  readonly selected: SelectorItem | undefined;
  /** Turns the caller's button into the selector's trigger, named by `label` unless it names itself. */
  readonly trigger: HeldSelectorParts["trigger"];
}

/** The props that draw the field, with Astryx's names and values. */
export interface SelectorLookProps<M> extends FieldLookProps {
  /** Auto opens a sheet on compact touch screens. The default is popover. */
  readonly presentation?: Presentation | undefined;
  /** Use the browser select on touch devices or on every device. A custom trigger takes precedence. */
  readonly nativePicker?: NativePicker | undefined;
  readonly labelTooltip?: string | undefined;
  readonly disabledMessage?: string | undefined;

  /** `md` by default. */
  readonly size?: SelectorSize | undefined;
  /** The box's look; `input`, the bordered field, by default. */
  readonly variant?: SelectorVariant | undefined;
  /** A glyph, or a registered name, before the value, in place of the option's own. */
  readonly startIcon?: Glyph | IconName | undefined;
  /** A spinner in the box, and `aria-busy` on it; an empty list then says nothing. */
  readonly isLoading?: boolean | undefined;
  /** Shows the list from the start, unless the selector is disabled or read-only. */
  readonly isDefaultOpen?: boolean | undefined;
  /** A search field at the top of the list, which filters it. */
  readonly hasSearch?: boolean | undefined;
  /** The search field's placeholder; "Search…" by default. */
  readonly searchPlaceholder?: string | undefined;
  /** The list's content with no options; "No options" by default. */
  readonly emptyText?: View.Input<M> | undefined;
  /** The list's content when the search matches nothing; "No results found" by default. */
  readonly emptySearchText?: View.Input<M> | undefined;
  /** The row edge that carries the check; `end` by default. */
  readonly indicatorPosition?: SelectorIndicatorPosition | undefined;
  /**
   * Draws a button of the caller's own with the selector's `trigger` part, in
   * place of the field and its box, with the list beside it. A button
   * with neither `aria-label` nor `aria-labelledby` is named by `label`: a
   * combobox takes no name from its text, so give the button the text it
   * shows as its `aria-label`. The other props of the field and its box draw
   * nothing.
   */
  readonly renderTrigger?:
    | ((select: SelectorTriggerParts) => View.Input<M>)
    | undefined;
  /**
   * A button in the box that clears the value: the kit's `Picked` with
   * `null` and the reason `none`.
   */
  readonly hasClear?: boolean | undefined;
  /** Draws an option in the list in place of its `label`. */
  readonly renderOption?: ((item: SelectorItem) => View.Input<M>) | undefined;
  /** Draws the picked option in the trigger in place of its `label`. */
  readonly renderValue?: ((item: SelectorItem) => View.Input<M>) | undefined;
}

export interface SelectorOptions<M> extends SelectorLookProps<M> {
  /** Names the instance under its parent; two selects there each need one. */
  readonly key?: string | undefined;
  /**
   * The kit's props, and `Field`'s `invalid`. `items` takes the kit's items
   * and all Astryx's `options` do: plain values, descriptions, icons, dividers
   * and sections. `placeholder` is "Select…" by default.
   */
  readonly props: SelectorProps & {
    readonly items: readonly SelectorListed<SelectorOptionData>[];
    readonly invalid?: boolean | undefined;
  };
  /**
   * The kit's `Picked`, with `hasSearch` its `RequestedInputValue`, and
   * `ChangedOpen` as the list opens and closes.
   */
  readonly onEmit?: SelectorOnEmit<M> | undefined;
  /** The kit's error part while `props.invalid`; "Invalid value", hidden, when left out. */
  readonly error?: string | undefined;
  /**
   * The `InputGroup` the select sits in, which its members callback hands
   * over. The group then draws the label, description and message, and the
   * select draws only its trigger and popup, joined to its neighbours.
   */
  readonly inputGroup?: InputGroupMember | undefined;
}

export const SelectorOmittedProps = {
  options: {
    rule: "kit-owns-it",
    reason:
      "The kit's `props.items`, which here takes all that `options` does.",
  },
  value: { rule: "kit-owns-it", reason: "The kit's `props.value`." },
  onChange: { rule: "kit-owns-it", reason: "The kit's `Picked`." },
  changeAction: {
    rule: "react-runtime",
    reason:
      "An async handler whose promise drives the pending state; `Picked` sends a message.",
  },
  placeholder: {
    rule: "kit-owns-it",
    reason: "The kit's `props.placeholder`.",
  },
  isDisabled: {
    rule: "kit-owns-it",
    reason: "The kit's and `Field`'s `props.disabled`.",
  },
  isReadOnly: { rule: "kit-owns-it", reason: "The kit's `props.readOnly`." },
  htmlName: { rule: "kit-owns-it", reason: "The kit's `props.name`." },
  ref: sharedOmissions.ref,
  placement: { rule: "kit-owns-it", reason: "The kit's `props.side`." },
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

/** Astryx's `SelectorOption` props. */
export interface SelectorOptionProps<M, R = never> {
  readonly label: View.Input<M, R>;
  /** A glyph, or a registered name, before the label. */
  readonly icon?: Glyph | IconName | undefined;
  readonly description?: View.Input<M, R> | undefined;
  /**
   * `stacked`, the default, draws the description below the label; `inline`
   * beside it, which `renderValue` in an `InputGroup` needs.
   */
  readonly layout?: "stacked" | "inline" | undefined;
  /** After the label and description. */
  readonly endContent?: View.Input<M, R> | undefined;
}

export const SelectorOptionOmittedProps = {
  ref: sharedOmissions.ref,
} satisfies OmittedProps;

/** The row of icon, label and description that `renderOption` and `renderValue` draw. */
export const SelectorOption = <M, R = never>(
  h: Html.H<M>,
  { icon, ...row }: SelectorOptionProps<M, R>,
): ElementOf<M, "div", R> =>
  withThemeProps(
    Item<M, "div", R>(h, {
      ...row,
      startContent:
        icon === undefined
          ? undefined
          : Icon(h, { icon, size: "sm", color: "secondary" }),
      xstyle: optionStyles.root,
    }),
    "selector-option",
    {},
  );

const placeholderOf = <M>(options: SelectorOptions<M>) =>
  options.props.placeholder ?? "Select…";

const optionRow = <M>(
  h: Html.H<M>,
  options: SelectorOptions<M>,
  parts: HeldSelectorParts,
  size: SelectorSize,
  data: SelectorItem,
) => {
  const { value } = data;
  const isSelected = value === parts.selected;
  const isDisabled = data.disabled === true;
  const isStart = options.indicatorPosition === "start";
  const themeMark = indicatorOf(h, "check");
  const selectedOnlyMark = parts
    .itemIndicator({
      element: withStyleX(elementOf(h, "span"), styles.itemMarkColumn),
      value,
    })
    ?.children(
      withThemeProps(
        Icon(h, { icon: "check", color: "accent", size: "sm" }),
        "selector-check",
        {},
      ),
    );
  const mark =
    themeMark === undefined
      ? selectedOnlyMark
      : withStyleX(elementOf(h, "span"), styles.itemMarkColumn)
          .attr("aria-hidden", "true")
          .children(
            themeMark(h, {
              state: isSelected ? "checked" : "unchecked",
              size: "sm",
              isDisabled,
            }),
          );
  return withStyleX(
    withThemeProps(
      parts.item({ element: elementOf(h, "div"), value }),
      "selector-option-row",
      {
        size,
        highlighted: parts.highlighted === value ? "highlighted" : undefined,
        selected: isSelected ? "selected" : undefined,
        disabled: isDisabled ? "disabled" : undefined,
      },
    ),
    [
      styles.item,
      itemSizeStyles[size],
      selectorHighlight(parts, value),
      isSelected && styles.itemSelected,
      isDisabled && styles.itemDisabled,
    ],
  ).children(
    withStyleX(parts.itemText(elementOf(h, "div")), [
      styles.itemContent,
      optionStyles.aligned,
    ]).children(
      isStart && mark,
      options.renderOption?.(data) ??
        SelectorOption(h, {
          icon: data.icon,
          label: data.label,
          description: data.description,
        }),
    ),
    !isStart && mark,
  );
};

const popupLayer = <M>(
  h: Html.H<M>,
  options: SelectorOptions<M>,
  parts: HeldSelectorParts,
  byValue: ReadonlyMap<string, SelectorItem>,
  size: SelectorSize,
  name: string | undefined,
) => {
  const isInput = (options.variant ?? "input") === "input";
  const isLoading = options.isLoading === true;
  const emptyId = h.id("selector-empty", options.key ?? options.label);
  const listStyles = [styles.dropdown, isInput && styles.inputListInset];
  const rows = selectorRows<M, SelectorOptionData>(h, parts, {
    name: "selector",
    listed: options.props.items,
    row: (item: KitCombobox.ComboboxItem) =>
      optionRow(h, options, parts, size, byValue.get(item.value) ?? item),
    emptyId: parts.input === undefined ? emptyId : undefined,
    emptyText: options.emptyText ?? "No options",
    emptySearchText: options.emptySearchText ?? "No results found",
    isLoading,
  });
  const popup = withStyleX(
    withThemeProps(
      parts.popup(elementOf(h, "div").attr("aria-label", name)),
      "selector-popup",
      {},
    ),
    [
      popoverStyles.surface,
      selectorSurfaceStyles.surface,
      selectorSurfaceStyles.edge,
      parts.input === undefined && listStyles,
      layerAnimations.below,
    ],
  );
  return parts
    .positioner(
      withStyleX(elementOf(h, "div"), [
        layerTextReset.reset,
        popoverPositionerStyles.base,
      ]),
    )
    .children(
      parts.input === undefined
        ? popup
            .attr(
              "aria-describedby",
              byValue.size === 0 && !isLoading ? emptyId : undefined,
            )
            .children(rows)
        : popup.children(
            selectorSearchPanel(h, parts, {
              name: "selector",
              placeholder: options.searchPlaceholder,
              isLoading,
              rowXstyle: isInput && styles.inputListInset,
              list: withStyleX(
                parts.list(elementOf(h, "div").attr("aria-label", name)),
                listStyles,
              ).children(rows),
            }),
          ),
    );
};

const triggerWithFieldState = (
  trigger: HeldSelectorParts["trigger"],
  state: {
    readonly label: string;
    readonly isLoading: boolean;
    readonly isInvalid: boolean;
  },
): HeldSelectorParts["trigger"] =>
  View.wrapPart(
    trigger,
    <B extends View.PartTarget<"button">>(element: B): ReturnType<B["attr"]> =>
      (trigger(element) as unknown as ElementOf<never, "button">).forward(
        (node) =>
          node.attrs({
            "aria-label":
              node.elementAttrs["aria-label"] ??
              (node.elementAttrs["aria-labelledby"] === undefined
                ? state.label
                : undefined),
            "aria-busy": state.isLoading ? "true" : undefined,
            "aria-invalid": state.isInvalid ? "true" : undefined,
          }),
      ) as unknown as ReturnType<B["attr"]>,
  );

const box = <M>(
  h: Html.H<M>,
  options: SelectorOptions<M>,
  parts: HeldSelectorParts,
  picked: SelectorItem | undefined,
  size: SelectorSize,
  field: FieldControl,
) => {
  const { member, status, isAttached, isDisabled, describedBy, name } = field;
  const variant = options.variant ?? "input";
  const isInput = variant === "input";
  const isGrouped = options.inputGroup !== undefined;
  const isLoading = options.isLoading === true;
  const isReadOnly = parts.readOnly && !isDisabled;
  const hasClear = options.hasClear === true;
  const clear =
    isDisabled || isReadOnly
      ? undefined
      : parts.clear?.(elementOf(h, "button"));
  const renderedValue =
    picked === undefined ? undefined : options.renderValue?.(picked);
  const icon =
    options.startIcon ??
    (renderedValue === undefined ? picked?.icon : undefined);
  const valueStyles = [
    styles.value,
    renderedValue === undefined && styles.valueLabel,
    renderedValue !== undefined && isGrouped && styles.valueInGroup,
  ];
  // The kit lines an option up with this part, so the icon is inside it.
  const value =
    icon === undefined
      ? withStyleX(parts.value(elementOf(h, "span")), valueStyles).children(
          renderedValue,
        )
      : withStyleX(parts.value(elementOf(h, "span")), [
          styles.value,
          styles.valueWithIcon,
          isGrouped && styles.valueInGroup,
        ]).children(
          Icon(h, { icon, size: "sm", color: "secondary" }),
          withStyleX(elementOf(h, "span"), valueStyles).children(
            renderedValue ??
              picked?.label ??
              (parts.placeholder
                ? placeholderOf(options)
                : options.props.value),
          ),
        );
  const keepsFocusLook = isInput && parts.input === undefined && parts.open;
  const trigger = withStyleX(
    withThemeProps(
      parts.trigger(
        member(
          h.button
            .attr("aria-label", name)
            .attr("aria-describedby", describedBy)
            .attr("aria-busy", isLoading ? "true" : undefined),
        ),
      ),
      "selector",
      {
        variant,
        size,
        status,
        disabled: isDisabled ? "disabled" : undefined,
        readonly: isReadOnly ? "readonly" : undefined,
      },
    ),
    [
      wrapperStyles.base,
      styles.box,
      sizeStyles[size],
      variant === "secondary" && selectorBoxStyles.secondary,
      variant === "ghost" && selectorBoxStyles.ghost,
      !isInput && [
        hasClear ? clearStyles.boxWithoutBorder : styles.contentWidth,
        styles.uncappedLine,
        interactionOverlayStyles.backgroundImage,
        styles.focusedBoxRing,
      ],
      isDisabled && wrapperStyles.disabled,
      isReadOnly && selectorBoxStyles.readOnly,
      !isInput && (isDisabled || isReadOnly) && selectorBoxStyles.noOverlay,
      parts.placeholder && styles.placeholder,
      keepsFocusLook && selectorOpenStyles.border,
      isInput && statusBoxStyles(status, isDisabled),
      keepsFocusLook && selectorOpenStyles.ring,
      isGrouped && [styles.inGroup, styles.uncappedLine],
      hasClear ? isGrouped && clearStyles.boxInGroup : field.boxXstyle,
      options.controlXstyle,
    ],
  )
    .onMount(PressFeedback())
    .children(
      value,
      isLoading && Spinner(h, { size: "sm" }).attr("aria-hidden", "true"),
      clear !== undefined && withStyleX(elementOf(h, "span"), clearStyles.room),
      selectorIndicator(h, {
        name: "selector",
        status: isAttached ? status : undefined,
        isReadOnly,
        isOpen: parts.open,
      }),
    );
  return hasClear
    ? withStyleX(elementOf(h, "div"), [
        clearStyles.wrapper,
        !isInput && clearStyles.wrapperWithoutBorder,
        field.boxXstyle,
      ]).children(
        trigger,
        clear !== undefined &&
          withStyleX(elementOf(h, "div"), [
            clearStyles.button,
            !isInput && clearStyles.buttonWithoutBorder,
          ]).children(clearButton(h, `Clear ${options.label}`, clear)),
      )
    : trigger;
};

/**
 * A labelled select with Astryx's look: the label, the description when
 * there is one, the trigger, the message box, and the popup of options. The
 * select keeps whether it is open, so a view that draws several gives each a
 * `key`.
 */
const anchoredSelector = <M>(
  h: Html.H<M>,
  options: SelectorOptions<M>,
  tracksPresentation?: boolean,
) => {
  const { renderTrigger, inputGroup: group } = options;
  const size = options.size ?? group?.size ?? "md";
  const { invalid, items, placeholder: _placeholder, ...props } = options.props;
  const { onEmit } = options;
  const { isRequired } = resolveOptionality(options);
  const byValue = new Map(optionsOf(items).map((item) => [item.value, item]));
  const picked =
    typeof props.value === "string" ? byValue.get(props.value) : undefined;
  const canOverlayValue =
    props.side === undefined && renderTrigger === undefined && byValue.size > 0;
  return HeldSelector(h, {
    key: options.key,
    props: {
      align: "start",
      // Astryx's offset, `--spacing-1`, and gutter. An empty list, which has
      // no option to lay over the value, opens against the trigger.
      sideOffset: byValue.size === 0 && options.hasSearch !== true ? 0 : 4,
      ...props,
      collisionPadding: layerGutter(scopeOf(h), props.collisionPadding),
      // The kit uses CSS margins for over-trigger placement and applies
      // `collisionPadding` beside the trigger.
      alignItemWithTrigger:
        scopeOf(h).layerInset === undefined &&
        (props.alignItemWithTrigger ?? canOverlayValue),
      placeholder: placeholderOf(options),
      items: kitItemsOf(items),
      disabled: props.disabled === true || group?.isDisabled === true,
      required: props.required ?? isRequired,
      hasSearch: options.hasSearch === true,
      tracksPresentation,
      hasClear: options.hasClear === true,
      isDefaultOpen: options.isDefaultOpen === true,
    },
    onEmit:
      typeof onEmit === "function"
        ? (event) =>
            event._tag === "PressedAction" ? undefined : onEmit(event)
        : everyEvent(onEmit),
    view: (parts) =>
      renderTrigger === undefined
        ? TextField(h, {
            id: "selector",
            key: options.key,
            disabledMessage: options.disabledMessage,
            // A borderless box keeps its message apart, as Astryx's does.
            look: {
              ...options,
              statusVariant:
                (options.variant ?? "input") === "input"
                  ? options.statusVariant
                  : "detached",
            },
            props: { disabled: props.disabled, invalid },
            error: options.error,
            label:
              group === undefined
                ? parts.label(elementOf(h, "div"))
                : undefined,
            inputGroup: group,
            control: (field) => [
              box(h, options, parts, picked, size, field),
              popupLayer(h, options, parts, byValue, size, field.name),
            ],
          })
        : withStyleX(elementOf(h, "div"), contentsStyles.contents).children(
            renderTrigger({
              open: parts.open,
              selected: picked,
              trigger: triggerWithFieldState(parts.trigger, {
                label: options.label,
                isLoading: options.isLoading === true,
                isInvalid: invalid === true,
              }),
            }),
            popupLayer(h, options, parts, byValue, size, options.label),
          ),
  });
};

const SheetMessage = UiSchema.TaggedEnum({
  Opened: {},
  Closed: {},
  Picked: { value: Schema.NullOr(Schema.String) },
  Searched: { event: SelectorEvents.cases.RequestedInputValue },
  FocusedFormControl: {},
  Cleared: {},
  Autofilled: { value: Schema.String },
});

const SheetTrigger = Html.ref("AstryxSelectorSheet.trigger", "button");

const SelectorSheet = Html.component({
  name: "AstryxSelectorSheet",
  props: Schema.Struct({
    initiallyOpen: Schema.Boolean,
    search: Schema.optional(
      Schema.Struct({
        ...selectorPropsFields,
        items: Schema.Array(KitCombobox.ComboboxItem),
        placeholder: KitSelect.SelectProps.fields.placeholder,
      }),
    ),
  }),
  model: Schema.Boolean,
  message: SheetMessage,
  reads: { presentation: { provider: PresentationKey, optional: true } },
  events: SelectorEvents,
  restore: false,
}).make({
  init: ({ props }) => props.initiallyOpen,
  update: {
    Opened: ($) =>
      $.set(true)
        .send(PresentationKey, presentationOpenChanged(true))
        .emit(SelectorEvents.ChangedOpen({ open: true })),
    Closed: ($) =>
      $.set(false)
        .send(PresentationKey, presentationOpenChanged(false))
        .emit(SelectorEvents.ChangedOpen({ open: false })),
    Picked: ($, { value }) =>
      $.set(false)
        .send(PresentationKey, presentationOpenChanged(false))
        .emit(SelectorEvents.Picked({ value, reason: "item-press" }))
        .emit(SelectorEvents.ChangedOpen({ open: false })),
    Searched: ($, { event }) => $.emit(event),
    Cleared: ($) =>
      $.emit(SelectorEvents.Picked({ value: null, reason: "none" })).run(
        HtmlCommand.Focus.make({ ref: SheetTrigger }).pipe(Command.asNoop),
      ),
    FocusedFormControl: ($) =>
      $.run(HtmlCommand.Focus.make({ ref: SheetTrigger }).pipe(Command.asNoop)),
    Autofilled: ($, { value }) =>
      $.emit(
        SelectorEvents.Picked({
          value: value === "" ? null : value,
          reason: "none",
        }),
      ),
  },
  parts: (p, open) =>
    p.child(KitDrawer.Drawer, {
      props: { open, swipeDirection: "down", virtualKeyboard: true },
      onEmit: {
        RequestedOpen: () => SheetMessage.Opened(),
        RequestedClose: () => SheetMessage.Closed(),
        Settled: () => undefined,
        Snapped: () => undefined,
      },
      parts: (sheet) => {
        const own = {
          open,
          sheet,
          trigger: p.part(sheet.trigger, (b) => b.ref(SheetTrigger)),
          clear: p.part("button", (b) => b.on("click", SheetMessage.Cleared())),
          formControl: p.part("input", (b) =>
            b
              .on("focus", SheetMessage.FocusedFormControl())
              .on("change", ({ value }) => SheetMessage.Autofilled({ value })),
          ),
          pick: p.part("button", (b, value: string) =>
            b.on("click", SheetMessage.Picked({ value })),
          ),
        };
        return p.props.search === undefined
          ? { ...own, search: undefined }
          : p.child(HeldSelector, {
              props: {
                ...p.props.search,
                name: undefined,
                hasSearch: true,
                hasClear: false,
                inline: true,
                isDefaultOpen: false,
              },
              onEmit: {
                Picked: ({ value }) =>
                  typeof value === "string"
                    ? SheetMessage.Picked({ value })
                    : undefined,
                RequestedInputValue: (event) =>
                  SheetMessage.Searched({ event }),
                ChangedOpen: () => undefined,
                PressedAction: () => undefined,
              },
              parts: (search) => ({ ...own, search }),
            });
      },
    }),
});

const selectorEvent = <M>(
  options: SelectorOptions<M>,
  event: SelectorEvent,
) => {
  const emit = options.onEmit;
  if (typeof emit === "function") return emit(event);
  switch (event._tag) {
    case "Picked": {
      return emit?.Picked(event);
    }
    case "ChangedOpen": {
      return emit?.ChangedOpen?.(event);
    }
    case "RequestedInputValue": {
      return emit?.RequestedInputValue?.(event);
    }
  }
};

const alternateSelector = <M>(
  h: Html.H<M>,
  options: SelectorOptions<M>,
  native: boolean,
) => {
  const { props, inputGroup } = options;
  const size = options.size ?? inputGroup?.size ?? "md";
  const items = optionsOf(props.items);
  const byValue = new Map(items.map((item) => [item.value, item]));
  const value = typeof props.value === "string" ? props.value : null;
  const selected = value === null ? undefined : byValue.get(value);
  const disabled = props.disabled === true || inputGroup?.isDisabled === true;
  const required = props.required ?? resolveOptionality(options).isRequired;
  const controlStyles = [
    wrapperStyles.base,
    styles.box,
    sizeStyles[size],
    options.controlXstyle,
  ];
  const renderField = (control: (field: FieldControl) => View.Input<M>) =>
    TextField(h, {
      id: "selector",
      key: options.key,
      look: options,
      props: { disabled, invalid: props.invalid },
      error: options.error,
      inputGroup,
      label: native ? undefined : elementOf(h, "div"),
      control,
    });

  if (native) {
    return renderField((field) =>
      withStyleX(field.control(elementOf(h, "select")), controlStyles)
        .attrs({
          "aria-label": field.name ?? options.label,
          "aria-describedby": field.describedBy,
          name: props.name,
          form: props.form,
          autocomplete: props.autoComplete,
          disabled: disabled ? "" : undefined,
          required: required ? "" : undefined,
        })
        .on("change", ({ value: picked }) =>
          selectorEvent(
            options,
            SelectorEvents.Picked({
              value: picked === "" && !byValue.has("") ? null : picked,
              reason: "item-press",
            }),
          ),
        )
        .children(
          !byValue.has("") &&
            elementOf(h, "option")
              .attrs({
                value: "",
                disabled: required ? "" : undefined,
              })
              .selected(selected === undefined)
              .children(placeholderOf(options)),
          items.map((item) =>
            elementOf(h, "option")
              .key(item.value)
              .attrs({
                value: item.value,
                disabled: item.disabled === true ? "" : undefined,
              })
              .selected(item.value === (selected?.value ?? ""))
              .children(item.label ?? item.value),
          ),
        ),
    );
  }

  return SelectorSheet(h, {
    key: options.key,
    props: {
      initiallyOpen:
        options.isDefaultOpen === true && !disabled && props.readOnly !== true,
      search: options.hasSearch
        ? {
            ...props,
            items: kitItemsOf(props.items),
            placeholder: placeholderOf(options),
          }
        : undefined,
    },
    onEmit: (event) => selectorEvent(options, event),
    view: (state) =>
      renderField((field) => [
        (props.name !== undefined ||
          required ||
          props.autoComplete !== undefined) &&
          withStyleX(
            state.formControl(h.input),
            visuallyHiddenStyles.visuallyHidden,
          )
            .attrs({
              type: "text",
              name: props.name,
              form: props.form,
              autocomplete: props.autoComplete,
              required: required ? "" : undefined,
              tabindex: "-1",
              "aria-hidden": "true",
            })
            .value(value ?? "")
            .disabled(disabled),
        bottomSheetView(
          h,
          {
            label: options.label,
            height: options.hasSearch ? "capped" : "hug",
            props: { open: state.open },
          },
          state.sheet,
          () => {
            const parts = state.search;
            if (parts !== undefined) {
              return selectorSearchPanel(h, parts, {
                name: "selector",
                placeholder: options.searchPlaceholder,
                isLoading: options.isLoading === true,
                rowXstyle: false,
                list: parts
                  .list(elementOf(h, "div").attr("aria-label", options.label))
                  .children(
                    selectorRows(h, parts, {
                      name: "selector",
                      listed: props.items,
                      row: (item) =>
                        optionRow(
                          h,
                          options,
                          parts,
                          size,
                          byValue.get(item.value) ?? item,
                        ),
                      emptyText: options.emptyText ?? "No options",
                      emptySearchText:
                        options.emptySearchText ?? "No results found",
                      isLoading: options.isLoading === true,
                    }),
                  ),
              });
            }
            return items.length === 0
              ? (options.emptyText ?? "No options")
              : items.map((item) =>
                  withStyleX(
                    state.pick(
                      elementOf(h, "button").attrs({
                        type: "button",
                        disabled:
                          props.readOnly === true || item.disabled === true
                            ? ""
                            : undefined,
                        "aria-pressed": value === item.value ? "true" : "false",
                      }),
                      item.value,
                    ),
                    [
                      styles.item,
                      itemSizeStyles[size],
                      value === item.value && styles.itemSelected,
                    ],
                  )
                    .key(item.value)
                    .children(
                      options.renderOption?.(item) ??
                        SelectorOption(h, {
                          label: item.label,
                          description: item.description,
                          icon: item.icon,
                        }),
                    ),
                );
          },
          () =>
            options.renderTrigger
              ? options.renderTrigger({
                  open: state.open,
                  selected,
                  trigger: triggerWithFieldState(
                    View.wrapPart(
                      state.trigger,
                      <B extends View.PartTarget<"button">>(element: B) =>
                        sheetButtonTrigger(
                          state.trigger,
                          disabled || options.isLoading === true,
                        )({ element }),
                    ),
                    {
                      label: options.label,
                      isLoading: options.isLoading === true,
                      isInvalid: props.invalid === true,
                    },
                  ),
                })
              : withStyleX(
                  state.trigger(
                    field.member(
                      elementOf(h, "button").attrs({
                        "aria-label": field.name ?? options.label,
                        "aria-describedby": field.describedBy,
                        disabled: disabled ? "" : undefined,
                      }),
                    ),
                  ),
                  controlStyles,
                ).children(
                  (selected && options.renderValue?.(selected)) ??
                    selected?.label ??
                    placeholderOf(options),
                  selectorIndicator(h, {
                    name: "selector",
                    status: field.isAttached ? field.status : undefined,
                    isReadOnly: props.readOnly === true,
                    isOpen: state.open,
                  }),
                ),
        ),
        options.renderTrigger === undefined &&
          options.hasClear === true &&
          value !== null &&
          !disabled &&
          clearButton(h, `Clear ${options.label}`, state.clear(h.button)),
      ]),
  });
};

export const Selector = <M>(
  h: Html.H<M>,
  options: SelectorOptions<M>,
): View.Content<M> => {
  const nativePicker =
    options.renderTrigger === undefined ? options.nativePicker : undefined;
  const presentation = options.presentation ?? "popover";
  if (
    options.props.readOnly === true ||
    (presentation === "popover" &&
      (nativePicker === undefined || nativePicker === "never"))
  ) {
    return anchoredSelector(h, options);
  }
  return popupPresentation<M, never>(
    h,
    options.key,
    {
      presentation,
      nativePicker,
      initiallyOpen:
        options.isDefaultOpen === true &&
        options.props.disabled !== true &&
        options.inputGroup?.isDisabled !== true,
    },
    (surface, isDefaultOpen) => {
      const current = { ...options, isDefaultOpen };
      return surface === "popover"
        ? anchoredSelector(h, current, true)
        : alternateSelector(h, current, surface === "native");
    },
  );
};
