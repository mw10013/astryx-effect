// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `MultiSelector`: the kit's `Select` with `multiple`, or with
 * `hasSearch` the kit's `Combobox` with `multiple` and `inputInPopup`, inside
 * `field.ts`'s field, with the look of Astryx 0.7.23
 * `MultiSelector/MultiSelector.tsx`, `Field/PanelSearchInput.tsx`,
 * `Field/inputStyles.stylex.ts` and `Popover/usePopover.tsx`. Each row draws
 * `CheckboxInput`'s box, inert, and a badge is a `Badge`.
 *
 * The behavior is the kit's, as `effect/ui/kit/Select` and
 * `effect/ui/kit/Combobox` document it. The port holds only whether the list
 * shows and the search's text, which it passes on.
 *
 * Left out: the clear button in the search row; option actions; the bottom
 * sheet; `disabledMessage` and `labelTooltip`; `statusVariant: 'tooltip'`,
 * which hides the status message behind hover and focus; use `attached` or
 * `detached` (#146).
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
  shadowVars,
  sizeVars,
  spacingVars,
  typeScaleVars,
  typographyVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import { interactionOverlayStyles } from "@astryxdesign/core/utils/interactionOverlay.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Schema from "effect/Schema";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as HtmlCommand from "effect/ui/html/HtmlCommand";
import * as Checkbox from "effect/ui/kit/Checkbox";
import * as KitCombobox from "effect/ui/kit/Combobox";
import * as KitSelect from "effect/ui/kit/Select";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import { Badge } from "./Badge.ts";
import { checkboxBox } from "./CheckboxInput.ts";
import { clearButton } from "./DateInput.ts";
import { Divider } from "./Divider.ts";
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
import { LOCALE } from "./locale.ts";
import { reducedMotionTransform } from "./reducedMotion.stylex";
import { Spinner } from "./Spinner.ts";
import { cutTextDirection } from "./textDirection.ts";

export type MultiSelectorSize = "sm" | "md" | "lg";
export type MultiSelectorVariant = "input" | "secondary" | "ghost";
export type MultiSelectorTriggerDisplay = "count" | "labels" | "badges";
export type MultiSelectorIndicatorPosition = "start" | "end";
export type MultiSelectorStatusType = FieldStatusType;
export type MultiSelectorLookStatusType = FieldLookStatusType;
export type MultiSelectorStatusVariant = FieldStatusVariant;

/**
 * One option: the value it selects, the label drawn and searched (the value
 * when left out), and whether it can be picked.
 */
export const MultiSelectorOptionData = Schema.Struct({
  value: Schema.String,
  label: Schema.optional(Schema.String),
  disabled: Schema.optional(Schema.Boolean),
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

const LAYER_OPEN = ':has([aria-expanded="true"])';
const COARSE = "@media (pointer: coarse)";
const FORCED_COLORS = "@media (forced-colors: active)";
const IOS = "@supports (-webkit-touch-callout: none)";

// Copied from Astryx 0.7.23 `MultiSelector/MultiSelector.tsx`. `trigger`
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
  // Copied from Astryx 0.7.23 `MultiSelector/MultiSelector.tsx`'s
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
  ghost: {
    width: "auto",
    borderWidth: 0,
    backgroundColor: "transparent",
    boxShadow: {
      default: "none",
      ':hover:not(:focus-within):where(:not(:disabled,[aria-disabled="true"]))':
        {
          "@media (hover: hover)": "none",
        },
      ":focus-within": "none",
    },
    fontWeight: fontWeightVars["--font-weight-medium"],
    transitionProperty: {
      default: "background-image, background-color, color, opacity, transform",
      [LAYER_OPEN]: "background-image, background-color, color, opacity",
    },
    "--_astryx-press-scale": "initial",
    transform: {
      default: "scale(1)",
      [`:active:not(${LAYER_OPEN})`]: {
        default: "scale(var(--_astryx-press-scale, 0.98))",
        [COARSE]: "scale(1)",
      },
      [`[data-astryx-press="on"]:not(${LAYER_OPEN})`]:
        "scale(var(--_astryx-press-scale, 0.98))",
    },
  },
  secondary: {
    borderWidth: 0,
    backgroundColor: colorVars["--color-neutral"],
    boxShadow: {
      default: "none",
      ':hover:not(:focus-within):where(:not(:disabled,[aria-disabled="true"]))':
        {
          "@media (hover: hover)": "none",
        },
      ":focus-within": "none",
    },
    fontWeight: fontWeightVars["--font-weight-medium"],
    transitionProperty: {
      default: "background-image, background-color, color, opacity, transform",
      [LAYER_OPEN]: "background-image, background-color, color, opacity",
    },
    "--_astryx-press-scale": "initial",
    transform: {
      default: "scale(1)",
      [`:active:not(${LAYER_OPEN})`]: {
        default: "scale(var(--_astryx-press-scale, 0.98))",
        [COARSE]: "scale(1)",
      },
      [`[data-astryx-press="on"]:not(${LAYER_OPEN})`]:
        "scale(var(--_astryx-press-scale, 0.98))",
    },
  },
  ghostDisabled: {
    backgroundImage: "none",
    transform: {
      default: "none",
      ":active": "none",
      '[data-astryx-press="on"]': "none",
    },
  },
  readOnly: {
    cursor: "default",
  },
  searchPanel: {
    display: "flex",
    flexDirection: "column",
    maxHeight: "var(--available-height)",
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
  sectionHeading: {
    paddingBlock: spacingVars["--spacing-1"],
    paddingInline: spacingVars["--spacing-2"],
    fontFamily: typographyVars["--font-family-body"],
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    color: colorVars["--color-text-secondary"],
    userSelect: "none",
  },
  divider: {
    marginBlock: spacingVars["--spacing-1"],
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
  itemHighlighted: {
    backgroundColor: colorVars["--color-overlay-hover"],
  },
  itemFocusVisible: {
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
  emptyState: {
    padding: spacingVars["--spacing-3"],
    textAlign: "center",
    color: colorVars["--color-text-secondary"],
    fontFamily: typographyVars["--font-family-body"],
    fontSize: typeScaleVars["--text-label-size"],
    lineHeight: typeScaleVars["--text-label-leading"],
  },
});

// Copied from Astryx 0.7.23 `MultiSelector/MultiSelector.tsx`.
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

// Copied from Astryx 0.7.23 `Field/inputStyles.stylex.ts`: its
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

// Copied from Astryx 0.7.23 `Field/PanelSearchInput.tsx`.
const searchStyles = stylex.create({
  wrapper: {
    paddingBlock: spacingVars["--spacing-1"],
    paddingInline: spacingVars["--spacing-1"],
  },
  field: {
    boxSizing: "border-box",
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-2"],
    width: "100%",
    paddingBlock: spacingVars["--spacing-1-5"],
    paddingInline: spacingVars["--spacing-2"],
    borderRadius: radiusVars["--radius-element"],
    transitionProperty: "box-shadow",
    transitionDuration: {
      default: durationVars["--duration-fast"],
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
    boxShadow: {
      default: "none",
      ":has(input:focus-visible)": `inset 0 0 0 2px ${colorVars["--color-accent"]}`,
    },
  },
  icon: {
    display: "flex",
    alignItems: "center",
    flexShrink: 0,
  },
  input: {
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0,
    padding: 0,
    margin: 0,
    borderWidth: 0,
    borderStyle: "none",
    backgroundColor: "transparent",
    color: colorVars["--color-text-primary"],
    fontFamily: typographyVars["--font-family-body"],
    fontSize: {
      default: typeScaleVars["--text-label-size"],
      [COARSE]: {
        [IOS]: `max(1rem, ${typeScaleVars["--text-label-size"]})`,
      },
    },
    lineHeight: typeScaleVars["--text-label-leading"],
    outline: "none",
    "::placeholder": {
      color: colorVars["--color-text-secondary"],
    },
  },
});

// Copied from Astryx 0.7.23 `Popover/usePopover.tsx`: the popover's surface.
// Its `minWidth` is the box's width, as Astryx's `anchor-size(width)`.
const surfaceStyles = stylex.create({
  surface: {
    boxSizing: "border-box",
    backgroundColor: colorVars["--color-background-popover"],
    color: colorVars["--color-text-primary"],
    "--_popover-radius": radiusVars["--radius-container"],
    borderRadius: "var(--_popover-radius)",
    boxShadow: shadowVars["--shadow-low"],
    minWidth: "var(--anchor-width)",
  },
  // `surfaceEdge.ts`'s forced-colors edge, with no focus ring: the kit
  // focuses the popup of an empty list, which Astryx never focuses.
  edge: {
    outlineWidth: { default: null, [FORCED_COLORS]: "1px" },
    outlineStyle: { default: "none", [FORCED_COLORS]: "solid" },
    outlineColor: { default: null, [FORCED_COLORS]: "CanvasText" },
    outlineOffset: { default: null, [FORCED_COLORS]: "-1px" },
  },
});

// The bordered box's `:focus-within` look, from `field.ts`'s
// `wrapperStyles`, while the list is open. Astryx keeps focus on its trigger
// while its list is open; the kit's select moves it into the popover, whose
// focus the box's `:focus-within` does not see.
const openStyles = stylex.create({
  border: {
    borderColor: {
      default: colorVars["--color-accent"],
      "@media (forced-colors: active)": "Highlight",
    },
  },
  ring: {
    boxShadow: `inset 0px 0px 0px 2px ${colorVars["--color-accent-muted"]}`,
  },
});

// The positioner is the kit's popover, which the browser gives a border, a
// fill and padding. Its margins stay: the kit reads them as its gaps to the
// viewport's edges.
const positionerStyles = stylex.create({
  base: {
    borderWidth: 0,
    paddingBlock: 0,
    paddingInline: 0,
    backgroundColor: "transparent",
    overflow: "visible",
  },
});

const {
  open: _open,
  items: _items,
  multiple: _multiple,
  placeholder: _placeholder,
  alignItemWithTrigger: _alignItemWithTrigger,
  ...sharedFields
} = KitSelect.SelectProps.fields;

/**
 * The props the kit's `Select` and `Combobox` share, without `multiple`,
 * which is always on, `open`, which the selector holds, and `items`, which
 * `options` lists. With `hasSearch`, also the combobox's `autoHighlight`
 * and `filter`.
 */
export const MultiSelectorProps = Schema.Struct({
  ...sharedFields,
  autoHighlight: KitCombobox.ComboboxProps.fields.autoHighlight,
  filter: KitCombobox.ComboboxProps.fields.filter,
});
export type MultiSelectorProps = typeof MultiSelectorProps.Type;

const ChangeReason = Schema.Union([
  KitCombobox.ComboboxChangeReason,
  KitSelect.SelectChangeReason,
]);

/**
 * What the selector emits: the kit's `Picked`, and with `hasSearch` its
 * `RequestedInputValue`.
 */
export const MultiSelectorEvents = UiSchema.TaggedEnum({
  Picked: { value: KitCombobox.ComboboxValue, reason: ChangeReason },
  RequestedInputValue: {
    inputValue: Schema.String,
    reason: KitCombobox.ComboboxChangeReason,
  },
});

type MultiSelectorEvents = typeof MultiSelectorEvents.Type;

const MultiSelectorMessage = UiSchema.TaggedEnum({
  RequestedOpenMultiSelector: {},
  RequestedCloseMultiSelector: {},
  PickedMultiSelector: {
    value: KitCombobox.ComboboxValue,
    reason: ChangeReason,
  },
  RequestedInputValueMultiSelector: {
    inputValue: Schema.String,
    reason: KitCombobox.ComboboxChangeReason,
  },
  PressedClearMultiSelector: {},
});

const Trigger = Html.ref("AstryxMultiSelector.trigger", "button");

const itemsOf = (
  options: readonly MultiSelectorOption[],
): readonly KitCombobox.ComboboxItem[] =>
  options.flatMap((option, index) => {
    const listed: readonly MultiSelectorOptionData[] =
      typeof option === "string"
        ? [{ value: option }]
        : "type" in option
          ? option.type === "section"
            ? option.options
            : []
          : [option];
    return listed.map((item) => ({
      ...item,
      label: item.label ?? item.value,
      group: String(index),
    }));
  });

const HeldMultiSelector = Html.component({
  name: "AstryxMultiSelector",
  props: Schema.Struct({
    ...MultiSelectorProps.fields,
    items: Schema.Array(KitCombobox.ComboboxItem),
    hasSearch: Schema.Boolean,
  }),
  model: Schema.Struct({ open: Schema.Boolean, inputValue: Schema.String }),
  message: MultiSelectorMessage,
  events: MultiSelectorEvents,
  restore: false,
}).make({
  init: () => ({ open: false, inputValue: "" }),
  update: {
    RequestedOpenMultiSelector: ($) => $.evolve({ open: true }),
    RequestedCloseMultiSelector: ($) => $.evolve({ open: false }),
    PickedMultiSelector: ($, { value, reason }) =>
      $.emit(MultiSelectorEvents.Picked({ value, reason })),
    RequestedInputValueMultiSelector: ($, { inputValue, reason }) =>
      $.evolve({ inputValue }).emit(
        MultiSelectorEvents.RequestedInputValue({ inputValue, reason }),
      ),
    PressedClearMultiSelector: ($) =>
      $.emit(MultiSelectorEvents.Picked({ value: [], reason: "none" })).run(
        HtmlCommand.Focus.make({ ref: Trigger }).pipe(Command.asNoop),
      ),
  },
  parts: (p, model) => {
    const { hasSearch, autoHighlight, filter, ...props } = p.props;
    const box = p.id("box");
    const shared = {
      ...props,
      anchor: box,
      open: model.open,
      multiple: true,
    } as const;
    const onEmit = {
      RequestedOpen: () => MultiSelectorMessage.RequestedOpenMultiSelector(),
      RequestedClose: () => MultiSelectorMessage.RequestedCloseMultiSelector(),
      Picked: ({
        value,
        reason,
      }: Parameters<typeof MultiSelectorMessage.PickedMultiSelector>[0]) =>
        MultiSelectorMessage.PickedMultiSelector({ value, reason }),
      Settled: () => undefined,
    };
    return hasSearch
      ? p.child(KitCombobox.Combobox, {
          props: {
            ...shared,
            inputValue: model.inputValue,
            inputInPopup: true,
            autoHighlight,
            filter,
            locale: LOCALE,
          },
          onEmit: {
            ...onEmit,
            RequestedInputValue: ({ inputValue, reason }) =>
              MultiSelectorMessage.RequestedInputValueMultiSelector({
                inputValue,
                reason,
              }),
            Highlighted: () => undefined,
          },
          parts: (combobox) => ({ ...combobox, box, clearSelect: undefined }),
        })
      : p.child(KitSelect.Select, {
          props: { ...shared, alignItemWithTrigger: false },
          onEmit,
          parts: (select) => ({
            ...select,
            box,
            items: p.props.items,
            input: undefined,
            trigger: p.part(select.trigger, (b) => b.ref(Trigger)),
            clear: undefined,
            clearSelect: p.part("button", (b) =>
              b
                .attr("type", "button")
                .on("click", MultiSelectorMessage.PressedClearMultiSelector()),
            ),
            empty: undefined,
          }),
        });
  },
});

type HeldOptions<M> = Parameters<typeof HeldMultiSelector<M>>[1];
type Parts<M> = Parameters<NonNullable<HeldOptions<M>["view"]>>[0];

/** The props that draw the field and its list, with Astryx's names and values. */
export interface MultiSelectorLookProps extends FieldLookProps {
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
  /** A search field at the top of the list, which filters it. */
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
  /** The kit's `Picked`, and with `hasSearch` its `RequestedInputValue`. */
  readonly onEmit?:
    | {
        readonly [Tag in MultiSelectorEvents["_tag"]]: (
          event: Extract<MultiSelectorEvents, { readonly _tag: Tag }>,
        ) => M | undefined;
      }
    | undefined;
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
  disabledMessage: {
    rule: "out-of-scope",
    reason: "A tooltip on the field, which no caller in the app shows.",
  },
  labelTooltip: {
    rule: "out-of-scope",
    reason: "A tooltip beside the label, which no caller in the app shows.",
  },
  renderOption: {
    rule: "react-runtime",
    reason: "A React render function; an option draws its `label`.",
  },
  presentation: {
    rule: "out-of-scope",
    reason: "The bottom sheet; the kit's popup is the one presentation.",
  },
  isDefaultOpen: {
    rule: "out-of-scope",
    reason: "No selector in the app opens before it is pressed.",
  },
  renderTrigger: {
    rule: "react-runtime",
    reason: "A React render function for the control the list hangs off.",
  },
  handleRef: sharedOmissions.ref,
  onOpenChange: {
    rule: "out-of-scope",
    reason:
      "Whether the list shows is the selector's own; no caller in the app reads it.",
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

const rows = <M>(
  h: Html.H<M>,
  options: MultiSelectorOptions<M>,
  parts: Parts<M>,
  chosen: ReadonlySet<string>,
) => {
  const size = options.size ?? "md";
  const isEnd = options.indicatorPosition === "end";
  const idKey = options.key ?? options.label;
  const row = (item: KitCombobox.ComboboxItem) => {
    const isSelected = chosen.has(item.value);
    const isDisabled = item.disabled === true;
    const isHighlighted = parts.highlighted === item.value;
    const checkbox = withStyleX(elementOf(h, "div"), [
      styles.checkbox,
      isEnd && styles.checkboxEnd,
    ])
      .attr("inert", "")
      .children(
        Checkbox.Checkbox(h, {
          key: `${idKey}-${item.value}`,
          props: { checked: isSelected, disabled: isDisabled },
          view: (box) =>
            checkboxBox(h, box, h.button, size === "lg" ? "md" : size),
        }),
      );
    return withStyleX(
      withThemeProps(
        parts.item({ element: elementOf(h, "div"), value: item.value }),
        "multi-selector-option",
        {
          size,
          highlighted: isHighlighted ? "highlighted" : undefined,
          selected: isSelected ? "selected" : undefined,
          disabled: isDisabled ? "disabled" : undefined,
        },
      ),
      [
        styles.item,
        itemSizeStyles[size],
        isHighlighted && styles.itemHighlighted,
        styles.itemFocusVisible,
        isDisabled && styles.itemDisabled,
      ],
    ).children(
      !isEnd && checkbox,
      withStyleX(elementOf(h, "span"), styles.itemLabel).children(item.label),
      isEnd && checkbox,
    );
  };
  const shown = Map.groupBy(parts.items, ({ group }) => group);
  const drawn: View.Input<M>[] = [];
  let pendingDivider: View.Input<M> = null;
  options.options.forEach((option, index) => {
    const key = String(index);
    if (
      typeof option !== "string" &&
      "type" in option &&
      option.type === "divider"
    ) {
      pendingDivider =
        drawn.length > 0 &&
        Divider(h, { xstyle: styles.divider })
          .attr("aria-hidden", "true")
          .key(`divider-${key}`);
      return;
    }
    const items = shown.get(key) ?? [];
    if (items.length === 0) return;
    const title =
      typeof option !== "string" && "title" in option
        ? option.title
        : undefined;
    drawn.push(
      pendingDivider,
      title === undefined
        ? items.map(row)
        : parts.group({ element: elementOf(h, "div"), group: key }).children(
            withStyleX(
              withThemeProps(
                parts.groupLabel({
                  element: elementOf(h, "div"),
                  group: key,
                }),
                "multi-selector-section-heading",
                {},
              ),
              styles.sectionHeading,
            ).children(title),
            items.map(row),
          ),
    );
    pendingDivider = null;
  });
  const isEmpty = parts.items.length === 0;
  const empty = withThemeProps(
    elementOf(h, "div"),
    "multi-selector-empty-state",
    {},
  );
  return [
    ...drawn,
    (parts.empty !== undefined || isEmpty) &&
      withStyleX(
        parts.empty?.(empty) ?? empty,
        isEmpty && styles.emptyState,
      ).children(
        options.options.length === 0
          ? (options.emptyText ?? "No options")
          : (options.emptySearchText ?? "No results found"),
      ),
  ];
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
  const group = options.inputGroup;
  const size = options.size ?? group?.size ?? "md";
  const variant = options.variant ?? "input";
  const isInput = variant === "input";
  const hasSearch = options.hasSearch === true;
  const { invalid, ...props } = options.props;
  const { isRequired } = resolveOptionality(options);
  const items = itemsOf(options.options);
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
      collisionPadding: LAYER_GUTTER,
      ...props,
      disabled: props.disabled === true || group?.isDisabled === true,
      required: props.required ?? isRequired,
      items,
      hasSearch,
    },
    onEmit: options.onEmit,
    view: (parts) =>
      TextField(h, {
        id: "multi-selector",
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
          const element = elementOf(h, "button");
          const clear =
            options.hasClear === true &&
            selected.length > 0 &&
            !isDisabled &&
            !isReadOnly
              ? (parts.clear?.({ element }) ?? parts.clearSelect?.(element))
              : undefined;
          const keepsFocusLook = isInput && !hasSearch && parts.open;
          const indicator =
            status !== undefined && isAttached
              ? Icon(h, {
                  icon: status,
                  size: "sm",
                  color: status,
                  xstyle: styles.icon,
                })
              : isReadOnly
                ? null
                : withThemeProps(
                    Icon(h, {
                      icon: "chevronDown",
                      color: "secondary",
                      size: "sm",
                      xstyle: [
                        styles.icon,
                        styles.iconRotation,
                        parts.open && styles.iconOpen,
                      ],
                    }),
                    "multi-selector-indicator-icon",
                    { state: parts.open ? "expanded" : "collapsed" },
                  );
          const list = withStyleX(
            elementOf(h, "div"),
            styles.dropdown,
          ).children(
            withStyleX(
              parts.list(elementOf(h, "div").attr("aria-label", name)),
              styles.listbox,
            ).children(...rows(h, options, parts, chosen)),
          );
          const popup = withStyleX(
            withThemeProps(
              parts.popup(elementOf(h, "div")),
              "multi-selector-popup",
              {},
            ),
            [surfaceStyles.surface, surfaceStyles.edge, layerAnimations.below],
          ).children(
            parts.input === undefined
              ? list
              : withStyleX(elementOf(h, "div"), styles.searchPanel).children(
                  withStyleX(
                    withThemeProps(
                      elementOf(h, "div"),
                      "multi-selector-search",
                      {},
                    ),
                    searchStyles.wrapper,
                  ).children(
                    withStyleX(
                      elementOf(h, "div"),
                      searchStyles.field,
                    ).children(
                      Icon(h, {
                        icon: "search",
                        size: "sm",
                        color: "secondary",
                        xstyle: searchStyles.icon,
                      }),
                      withStyleX(parts.input(h.input), searchStyles.input)
                        .attr("aria-label", "Search options")
                        .attr(
                          "placeholder",
                          options.searchPlaceholder ?? "Search…",
                        )
                        .attr("enterkeyhint", "search"),
                    ),
                  ),
                  Divider(h),
                  list,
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
              variant === "secondary" && styles.secondary,
              variant === "ghost" && styles.ghost,
              !isInput && rowStyles.uncapped,
              !isInput && interactionOverlayStyles.backgroundImage,
              !isInput && focusOutlineStyles.focusWithin,
              isDisabled && wrapperStyles.disabled,
              isReadOnly && styles.readOnly,
              !isInput && isDisabled && styles.ghostDisabled,
              !isInput && isReadOnly && styles.ghostDisabled,
              selected.length === 0 && styles.placeholder,
              keepsFocusLook && openStyles.border,
              isInput && status !== undefined && statusBorderStyles[status],
              isInput &&
                status !== undefined &&
                !isDisabled &&
                statusHoverShadowStyles[status],
              keepsFocusLook && openStyles.ring,
              group !== undefined && [styles.inGroup, rowStyles.uncapped],
              boxXstyle,
              options.controlXstyle,
            ],
          )
            .attr("id", parts.box)
            .children(
              options.startIcon !== undefined &&
                Icon(h, {
                  icon: options.startIcon,
                  size: "sm",
                  color: "secondary",
                }),
              withStyleX(
                parts.trigger(
                  member(
                    h.button
                      .attr("aria-label", name)
                      .attr("aria-describedby", describedBy),
                  ),
                ),
                [styles.trigger, isReadOnly && styles.readOnly],
              ).children(
                withStyleX(elementOf(h, "span"), styles.content).children(
                  display(h, options, selected),
                ),
              ),
              options.isLoading === true &&
                Spinner(h, { size: "sm" }).attr("aria-hidden", "true"),
              clear !== undefined &&
                clearButton(h, `Clear all ${options.label}`, clear),
              indicator,
              parts
                .positioner(
                  withStyleX(elementOf(h, "div"), [
                    layerTextReset.reset,
                    positionerStyles.base,
                  ]),
                )
                .children(popup),
            );
        },
      }),
  });
};
