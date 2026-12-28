// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Selector`, its look ported from Astryx 0.7.35
 * `Selector/Selector.tsx`, `Item/Item.tsx` and `Popover/usePopover.tsx`, and
 * drawn on the kit's `Select`. The chevron and the check are
 * `Icon`'s names. The field around it, its label, description
 * and message box, is `fieldParts.ts`'s, shared with `TextInput`.
 *
 * The behavior is the kit's, as `effect/ui/kit/Select` documents it: the
 * keyboard, the typeahead, the popup laid over the trigger with the selected
 * item over the trigger's text, and the form inputs. Its props, `open`
 * aside, are the kit's `SelectProps`, and its one event is the kit's
 * `Picked`.
 *
 * The kit's select is controlled. No caller in this app decides when a
 * select opens, so this one holds `open` in its own Model and grants every
 * `RequestedOpen` and `RequestedClose`, as `Tooltip` does.
 *
 * The kit's trigger is Astryx's bordered box, which in Astryx is a `<div>`
 * that opens the list around a borderless `<button>`. Unlike Astryx's, a
 * disabled trigger is natively `disabled`, as the kit makes it, so it leaves
 * the tab order. The kit moves focus to the highlighted option, where
 * Astryx keeps it on the trigger, so Astryx's keyboard ring on the option
 * draws on its `:focus-visible`.
 *
 * `hasClear`'s button lies over the box, which can't hold a button in a
 * button, and always returns focus to the trigger. While it shows, Delete and
 * Backspace on the closed trigger clear too, as in Astryx.
 *
 * Left out: `variant`s other than `input`; options' descriptions and icons,
 * dividers and sections; `hasSearch`, `startIcon`, `isLoading`; the
 * bottom sheet;
 * `statusVariant: 'tooltip'`, which hides the status message behind hover and
 * focus; use `attached` or `detached` (#146).
 */

import { layerAnimations } from "@astryxdesign/core/Layer/layerAnimations.stylex";
import { layerTextReset } from "@astryxdesign/core/Layer/layerTextReset.stylex";
import {
  borderVars,
  colorVars,
  durationVars,
  easeVars,
  focusVars,
  fontWeightVars,
  radiusVars,
  sizeVars,
  spacingVars,
  typeScaleVars,
  typographyVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Schema from "effect/Schema";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as HtmlCommand from "effect/ui/html/HtmlCommand";
import * as KitSelect from "effect/ui/kit/Select";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import { clearButton } from "./clearButton.ts";
import {
  type FieldLookProps,
  type FieldStatusType,
  resolveOptionality,
  statusBoxStyles,
  TextField,
  wrapperStyles,
} from "./fieldParts.ts";
import { Icon } from "./Icon.ts";
import type { InputGroupMember } from "./inputGroupMember.ts";
import {
  elementOf,
  LAYER_GUTTER,
  type OmittedProps,
  sharedOmissions,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { popoverPositionerStyles, popoverStyles } from "./Popover.ts";
import { reducedMotionTransform } from "./reducedMotion.stylex";
import { surfaceEdgeStyles } from "./surfaceEdge.ts";

export type SelectorSize = "sm" | "md" | "lg";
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
    lineHeight: `max(${spacingVars["--spacing-5"]}, 20px, 1rem)`,
  },
  value: {
    flexGrow: 1,
    minWidth: 0,
    overflow: "hidden",
    textAlign: "start",
  },
  valueLabel: {
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  valueInGroup: {
    maxHeight: "100%",
  },
  icon: {
    flexShrink: 0,
  },
  iconRotation: {
    transitionProperty: "transform",
    transitionDuration: {
      default: `calc(${durationVars["--duration-fast"]} * ${reducedMotionTransform.factor})`,
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
    transformOrigin: "center",
  },
  iconOpen: {
    transform: "rotate(180deg)",
  },
  readOnly: {
    cursor: "default",
  },
  dropdown: {
    boxSizing: "border-box",
    minHeight: 0,
    maxHeight: "min(300px, var(--available-height))",
    overflowY: "auto",
    outline: "none",
    paddingBlock: spacingVars["--spacing-1"],
    paddingInline: `calc(${spacingVars["--spacing-1"]} + ${borderVars["--border-width"]})`,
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
  itemHighlighted: {
    backgroundColor: colorVars["--color-overlay-hover"],
  },
  itemKeyboardHighlighted: {
    outlineWidth: {
      default: null,
      ":focus-visible": focusVars["--focus-outline-width"],
    },
    outlineStyle: {
      default: null,
      ":focus-visible": focusVars["--focus-outline-style"],
    },
    outlineColor: {
      default: null,
      ":focus-visible": focusVars["--focus-outline-color"],
    },
    outlineOffset: {
      default: null,
      ":focus-visible": `calc(-1 * ${focusVars["--focus-outline-width"]})`,
    },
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

// Copied from Astryx 0.7.35 `Item/Item.tsx` and `Selector/SelectorOption.tsx`:
// the option's row inside the item, at no padding, and its label.
const optionStyles = stylex.create({
  root: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-2"],
    position: "relative",
    boxSizing: "border-box",
    textAlign: "start",
    minWidth: 0,
    paddingBlock: 0,
    paddingInline: 0,
    borderRadius: 0,
  },
  content: {
    display: "flex",
    flexDirection: "column",
    flex: 1,
    minWidth: 0,
    textAlign: "start",
  },
  label: {
    color: `var(--_item-label-color, ${colorVars["--color-text-primary"]})`,
    fontSize: typeScaleVars["--text-body-size"],
    lineHeight: typeScaleVars["--text-body-leading"],
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  // The kit lays the selected label's center over the value's. Astryx's
  // list lands a border width higher, so the label's box reaches two border
  // widths lower than its text, which takes no room, and the kit lifts the
  // list by one.
  aligned: {
    paddingBlockEnd: `calc(2 * ${borderVars["--border-width"]})`,
    marginBlockEnd: `calc(-2 * ${borderVars["--border-width"]})`,
  },
});

const surfaceStyles = stylex.create({
  surface: {
    minWidth: "var(--anchor-width)",
  },
});

// The clear button lies over the box, before its 16px icon. `room` keeps the
// value out from under it.
const clearStyles = stylex.create({
  wrapper: {
    position: "relative",
    boxSizing: "border-box",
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
});

// The kit's `icon` part around Astryx's chevron, which lays out as the
// box's child.
const contentsStyles = stylex.create({
  contents: { display: "contents" },
});

const { open: _open, ...propsFields } = KitSelect.SelectProps.fields;

/** The kit's `SelectProps` without `open`, which the select holds. */
export const SelectorProps = Schema.Struct(propsFields);
export type SelectorProps = typeof SelectorProps.Type;

/** What the select emits: the kit's `Picked`. */
export const SelectorEvents = UiSchema.TaggedEnum({
  Picked: {
    value: KitSelect.SelectValue,
    reason: KitSelect.SelectChangeReason,
  },
});

const SelectorMessage = UiSchema.TaggedEnum({
  RequestedOpenSelector: {},
  RequestedCloseSelector: {},
  PickedSelector: {
    value: KitSelect.SelectValue,
    reason: KitSelect.SelectChangeReason,
  },
  PressedClearSelector: {},
});

const Trigger = Html.ref("AstryxSelector.trigger", "button");

/**
 * The kit's `Select` with `open` in its Model, which grants each request
 * and passes `Picked` on. Its parts are the kit's, `clear`, and
 * `clearableTrigger`, the trigger while there is a value to clear.
 */
const HeldSelect = Html.component({
  name: "AstryxSelector",
  props: SelectorProps,
  model: Schema.Struct({ open: Schema.Boolean }),
  message: SelectorMessage,
  events: SelectorEvents,
  restore: false,
}).make({
  init: () => ({ open: false }),
  update: {
    RequestedOpenSelector: ($) => $.evolve({ open: true }),
    RequestedCloseSelector: ($) => $.evolve({ open: false }),
    PickedSelector: ($, { value, reason }) =>
      $.emit(SelectorEvents.Picked({ value, reason })),
    PressedClearSelector: ($) =>
      $.emit(SelectorEvents.Picked({ value: null, reason: "none" })).run(
        HtmlCommand.Focus.make({ ref: Trigger }).pipe(Command.asNoop),
      ),
  },
  parts: (p, model) =>
    p.child(KitSelect.Select, {
      props: {
        // Off the trigger, Astryx's offset, `--spacing-1`, and gutter.
        sideOffset: 4,
        collisionPadding: LAYER_GUTTER,
        ...p.props,
        open: model.open,
      },
      onEmit: {
        RequestedOpen: () => SelectorMessage.RequestedOpenSelector(),
        RequestedClose: () => SelectorMessage.RequestedCloseSelector(),
        Picked: ({ value, reason }) =>
          SelectorMessage.PickedSelector({ value, reason }),
        Settled: () => undefined,
      },
      parts: (select) => ({
        ...select,
        trigger: p.part(select.trigger, (b) => b.ref(Trigger)),
        clearableTrigger: p.part(select.trigger, (b) =>
          b
            .ref(Trigger)
            .on(
              "keydown",
              ({ key }) =>
                !model.open && (key === "Delete" || key === "Backspace")
                  ? SelectorMessage.PressedClearSelector()
                  : undefined,
              { preventDefault: true },
            ),
        ),
        clear: p.part("button", (b) =>
          b.on("click", SelectorMessage.PressedClearSelector()),
        ),
      }),
    }),
});

type HeldOptions<M> = Parameters<typeof HeldSelect<M>>[1];

/** The props that draw the field, with Astryx's names and values. */
export interface SelectorLookProps<M> extends FieldLookProps {
  /** `md` by default. */
  readonly size?: SelectorSize | undefined;
  /**
   * A button in the box that clears the value: the kit's `Picked` with
   * `null` and the reason `none`.
   */
  readonly hasClear?: boolean | undefined;
  /** Draws an option in the list in place of its `label`. */
  readonly renderOption?:
    | ((item: KitSelect.SelectItem) => View.Input<M>)
    | undefined;
  /** Draws the picked option in the trigger in place of its `label`. */
  readonly renderValue?:
    | ((item: KitSelect.SelectItem) => View.Input<M>)
    | undefined;
}

export interface SelectorOptions<M> extends SelectorLookProps<M> {
  /** Names the instance under its parent; two selects there each need one. */
  readonly key?: string | undefined;
  /** The kit's props, `open` aside, and `Field`'s `invalid`. */
  readonly props: SelectorProps & { readonly invalid?: boolean | undefined };
  /** The kit's `Picked`. */
  readonly onEmit?: HeldOptions<M>["onEmit"];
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
  options: { rule: "kit-owns-it", reason: "The kit's `props.items`." },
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
  isDefaultOpen: {
    rule: "out-of-scope",
    reason: "No select in the app opens before it is pressed.",
  },
  variant: {
    rule: "out-of-scope",
    reason: "The `secondary` and `ghost` triggers, which no caller draws.",
  },
  hasSearch: {
    rule: "out-of-scope",
    reason: "The search field in the popup.",
  },
  searchPlaceholder: {
    rule: "out-of-scope",
    reason: "The search field in the popup.",
  },
  emptySearchText: {
    rule: "out-of-scope",
    reason: "The search field in the popup.",
  },
  emptyText: {
    rule: "out-of-scope",
    reason: "The popup's text for no options, which no caller draws.",
  },
  renderTrigger: {
    rule: "out-of-scope",
    reason: "A trigger of the caller's own, which no caller draws.",
  },
  indicatorPosition: {
    rule: "out-of-scope",
    reason: "The check at the option's start, which no caller draws.",
  },
  presentation: {
    rule: "out-of-scope",
    reason: "The bottom sheet; the kit's popup is the one presentation.",
  },
  startIcon: {
    rule: "out-of-scope",
    reason: "The icon inside the field, before the value.",
  },
  isLoading: {
    rule: "out-of-scope",
    reason: "The spinner that shows `changeAction` pending.",
  },
  disabledMessage: {
    rule: "out-of-scope",
    reason: "A tooltip on the field, which no caller in the app shows.",
  },
  labelTooltip: {
    rule: "out-of-scope",
    reason: "A tooltip beside the label, which no caller in the app shows.",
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

/**
 * A labelled select with Astryx's look: the label, the description when
 * there is one, the trigger, the message box, and the popup of options. The
 * select keeps whether it is open, so a view that draws several gives each a
 * `key`.
 */
export const Selector = <M>(h: Html.H<M>, options: SelectorOptions<M>) => {
  const group = options.inputGroup;
  const size = options.size ?? group?.size ?? "md";
  const { invalid, ...props } = options.props;
  const { isRequired } = resolveOptionality(options);
  return HeldSelect(h, {
    key: options.key,
    props: {
      ...props,
      disabled: props.disabled === true || group?.isDisabled === true,
      required: props.required ?? isRequired,
    },
    onEmit: options.onEmit,
    view: (select) =>
      TextField(h, {
        id: "selector",
        key: options.key,
        look: options,
        props: { disabled: props.disabled, invalid },
        error: options.error,
        label:
          group === undefined ? select.label(elementOf(h, "div")) : undefined,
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
          const isReadOnly = select.readOnly && !isDisabled;
          const picked = props.items.find(
            ({ value }) => value === select.selected,
          );
          const renderedValue =
            picked === undefined ? undefined : options.renderValue?.(picked);
          const icon =
            status !== undefined && isAttached
              ? withThemeProps(
                  Icon(h, { icon: status, size: "sm", color: status }),
                  "input-status-icon",
                  { size: "sm", status },
                )
              : isReadOnly
                ? null
                : withStyleX(
                    select.icon(elementOf(h, "span")),
                    contentsStyles.contents,
                  ).children(
                    withThemeProps(
                      Icon(h, {
                        icon: "chevronDown",
                        color: "secondary",
                        xstyle: [
                          styles.icon,
                          styles.iconRotation,
                          select.open && styles.iconOpen,
                        ],
                        size: "sm",
                      }),
                      "selector-indicator-icon",
                      { state: select.open ? "expanded" : "collapsed" },
                    ),
                  );
          const hasClear = options.hasClear === true;
          const showsClear =
            hasClear &&
            typeof props.value === "string" &&
            !isDisabled &&
            !isReadOnly;
          const box = withStyleX(
            withThemeProps(
              (showsClear ? select.clearableTrigger : select.trigger)(
                member(
                  h.button
                    .attr("aria-label", name)
                    .attr("aria-describedby", describedBy),
                ),
              ),
              "selector",
              {
                variant: "input",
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
              isDisabled && wrapperStyles.disabled,
              isReadOnly && styles.readOnly,
              select.placeholder && styles.placeholder,
              statusBoxStyles(status, isDisabled),
              group !== undefined && styles.inGroup,
              hasClear
                ? group !== undefined && clearStyles.boxInGroup
                : boxXstyle,
              options.controlXstyle,
            ],
          ).children(
            withStyleX(select.value(elementOf(h, "span")), [
              styles.value,
              renderedValue === undefined && styles.valueLabel,
              renderedValue !== undefined &&
                group !== undefined &&
                styles.valueInGroup,
            ]).children(renderedValue),
            showsClear && withStyleX(elementOf(h, "span"), clearStyles.room),
            icon,
          );
          return [
            hasClear
              ? withStyleX(elementOf(h, "div"), [
                  clearStyles.wrapper,
                  boxXstyle,
                ]).children(
                  box,
                  showsClear &&
                    withStyleX(
                      elementOf(h, "div"),
                      clearStyles.button,
                    ).children(
                      clearButton(
                        h,
                        `Clear ${options.label}`,
                        select.clear(elementOf(h, "button")),
                      ),
                    ),
                )
              : box,
            select
              .positioner(
                withStyleX(elementOf(h, "div"), [
                  layerTextReset.reset,
                  popoverPositionerStyles.base,
                ]),
              )
              .children(
                withStyleX(
                  withThemeProps(
                    select.popup(elementOf(h, "div").attr("aria-label", name)),
                    "selector-popup",
                    {},
                  ),
                  [
                    surfaceEdgeStyles.edgeWithFocusRing,
                    popoverStyles.surface,
                    surfaceStyles.surface,
                    styles.dropdown,
                    layerAnimations.below,
                  ],
                ).children(
                  props.items.map((item) => {
                    const isSelected = item.value === select.selected;
                    const isItemDisabled = item.disabled === true;
                    return withStyleX(
                      withThemeProps(
                        select.item({
                          element: elementOf(h, "div"),
                          value: item.value,
                        }),
                        "selector-option-row",
                        {
                          size,
                          highlighted:
                            select.highlighted === item.value
                              ? "highlighted"
                              : undefined,
                          selected: isSelected ? "selected" : undefined,
                          disabled: isItemDisabled ? "disabled" : undefined,
                        },
                      ),
                      [
                        styles.item,
                        itemSizeStyles[size],
                        select.highlighted === item.value &&
                          styles.itemHighlighted,
                        styles.itemKeyboardHighlighted,
                        isSelected && styles.itemSelected,
                        isItemDisabled && styles.itemDisabled,
                      ],
                    ).children(
                      withStyleX(
                        elementOf(h, "span"),
                        styles.itemContent,
                      ).children(
                        options.renderOption === undefined
                          ? withStyleX(
                              withThemeProps(
                                withThemeProps(elementOf(h, "div"), "item", {
                                  density: "balanced",
                                  align: "center",
                                }),
                                "selector-option",
                                {},
                              ),
                              optionStyles.root,
                            ).children(
                              withStyleX(
                                elementOf(h, "span"),
                                optionStyles.content,
                              ).children(
                                withStyleX(
                                  select.itemText(elementOf(h, "div")),
                                  [optionStyles.label, optionStyles.aligned],
                                ).children(item.label),
                              ),
                            )
                          : withStyleX(select.itemText(elementOf(h, "div")), [
                              styles.itemContent,
                              optionStyles.aligned,
                            ]).children(options.renderOption(item)),
                      ),
                      select
                        .itemIndicator({
                          element: withStyleX(
                            elementOf(h, "span"),
                            styles.itemMarkColumn,
                          ),
                          value: item.value,
                        })
                        ?.children(
                          withThemeProps(
                            Icon(h, {
                              icon: "check",
                              color: "accent",
                              size: "sm",
                            }),
                            "selector-check",
                            {},
                          ),
                        ),
                    );
                  }),
                ),
              ),
          ];
        },
      }),
  });
};
