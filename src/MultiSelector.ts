// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `MultiSelector`, its look ported from Astryx 0.7.23
 * `MultiSelector/MultiSelector.tsx`, `Field/PanelSearchInput.tsx`,
 * `Field/inputStyles.stylex.ts` and `Popover/usePopover.tsx`, and drawn on
 * the kit's `Select` with `multiple`, or with `hasSearch` on the kit's
 * `Combobox` with `multiple` and `inputInPopup`, the one kit list that
 * filters. The field around it, its label, description and message box, is
 * `field.ts`'s. Each row draws this repo's `CheckboxInput`, inert, as
 * Astryx draws its decorative one; a badge is this repo's `Badge`.
 *
 * The behavior is the kit's, as `effect/ui/kit/Select` and
 * `effect/ui/kit/Combobox` document it: the keyboard, the popup, picking a
 * row while the list stays open, and the form inputs. It emits `Picked`, the
 * whole new selection, and `Created`. With `hasSearch`, the kit's combobox
 * clears the query on a pick that it filtered, and the kit's matcher ignores
 * accents and punctuation besides case. Enter in the search never submits a
 * form and Space there types, as in Astryx, and Shift+Tab closes the list and
 * returns to the trigger, as without search; Astryx's goes on to the field
 * before it.
 *
 * A read-only selector opens no list.
 *
 * The selector holds whether its list is open, the search's text, and the
 * values selected when the list opened, so each run of options and each
 * section lists those first, as Astryx's does. The select-all row is a kit
 * item of its own value, which `Picked` turns into every enabled option the
 * list draws, or none of them. With `hasCreate`, so is the `Create "<query>"`
 * row, drawn first while the trimmed query equals no option's label under the
 * kit's matcher. Picking it emits `Created`, the query and the selection with
 * it added, and the app adds the option. Unlike Astryx's, a query that is an
 * option's value lists that option instead: a created option's value is its
 * text, so creating it would give two options one value. The kit's
 * `autoHighlight` highlights the first row as the query changes, so Enter
 * picks the create row where Astryx's Enter creates with no row highlighted.
 *
 * The bordered box is a `<div>` around the kit's trigger `<button>`, as in
 * Astryx; the button's `::after` covers the box, so a press anywhere on it
 * but the clear button presses the trigger. Unlike Astryx's, a disabled
 * trigger is natively `disabled`, as the kit makes it, so it leaves the tab
 * order. Without search the kit moves focus to the highlighted option, where
 * Astryx keeps it on the trigger, so the option's keyboard ring draws on its
 * `:focus-visible`.
 *
 * Left out: the clear button in the search row; the announcements of the
 * create row and of a created option; option actions; the bottom sheet;
 * `statusVariant: 'tooltip'`, which hides the status message behind hover
 * and focus; use `attached` or `detached` (#146).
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
import * as KitCombobox from "effect/ui/kit/Combobox";
import * as KitSelect from "effect/ui/kit/Select";
import * as UiSchema from "effect/ui/UiSchema";

import { Badge } from "./Badge.ts";
import { CheckboxInput } from "./CheckboxInput.ts";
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
import { HoldPopupLayer, keepInputKeys } from "./listField.ts";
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

// Astryx's sentinel for the select-all row.
const SELECT_ALL = "__xds_select_all__";
// Astryx's prefix for the create row's value, before the query it creates.
const CREATE = "__astryx_multi_selector_create__";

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
  selectAll: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-2"],
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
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
  itemKeyboardHighlighted: {
    outlineWidth: focusVars["--focus-outline-width"],
    outlineStyle: focusVars["--focus-outline-style"],
    outlineColor: focusVars["--focus-outline-color"],
    outlineOffset: `calc(-1 * ${focusVars["--focus-outline-width"]})`,
  },
  // The same ring, on the option the kit focuses.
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

// Copied from Astryx 0.7.23 `MultiSelector/MultiSelector.tsx`.
const selectAllSizeStyles = stylex.create({
  sm: {
    paddingInline: spacingVars["--spacing-1"],
    paddingBlock: spacingVars["--spacing-0-5"],
  },
  md: {
    paddingInline: spacingVars["--spacing-2"],
    paddingBlock: spacingVars["--spacing-1"],
  },
  lg: {
    paddingInline: spacingVars["--spacing-2"],
    paddingBlock: spacingVars["--spacing-1"],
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

// The positioner is the kit's popover, which the browser gives a border, a
// fill and padding. Its margins stay: the kit reads them as its gaps to the
// viewport's edges.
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

const positionerStyles = stylex.create({
  base: {
    borderWidth: 0,
    paddingBlock: 0,
    paddingInline: 0,
    backgroundColor: "transparent",
    overflow: "visible",
  },
});

/** The behavior props the selector passes to the kit. */
export const MultiSelectorProps = Schema.Struct({
  /** The selected values. */
  value: Schema.Array(Schema.String),
  disabled: Schema.optional(Schema.Boolean),
  readOnly: Schema.optional(Schema.Boolean),
  required: Schema.optional(Schema.Boolean),
  name: Schema.optional(Schema.String),
  form: Schema.optional(Schema.String),
  id: Schema.optional(Schema.String),
});
export type MultiSelectorProps = typeof MultiSelectorProps.Type;

const HeldProps = Schema.Struct({
  ...MultiSelectorProps.fields,
  options: Schema.Array(MultiSelectorOption),
  hasSearch: Schema.Boolean,
  hasSelectAll: Schema.Boolean,
  selectAllLabel: Schema.String,
  /** A search that can create: `hasSearch` and `hasCreate`, not loading. */
  hasCreate: Schema.Boolean,
  hasClear: Schema.Boolean,
});
type HeldProps = typeof HeldProps.Type;

const HeldModel = Schema.Struct({
  open: Schema.Boolean,
  query: Schema.String,
  /** The values selected when the list opened, which it lists first. */
  first: Schema.Array(Schema.String),
  /** Whether a key moved the search list's highlight. */
  isKeyHighlight: Schema.Boolean,
});
type HeldModel = typeof HeldModel.Type;

/**
 * What the selector emits: `Picked`, the whole new selection, or `Created`,
 * the trimmed query of the create row picked and the selection with it
 * added, Astryx's `create` change. The app adds an option for the query.
 */
export const MultiSelectorEvents = UiSchema.TaggedEnum({
  Picked: { value: Schema.Array(Schema.String) },
  Created: { value: Schema.Array(Schema.String), query: Schema.String },
});

const MultiSelectorMessage = UiSchema.TaggedEnum({
  RequestedOpenMultiSelector: {},
  RequestedCloseMultiSelector: {},
  RequestedMultiSelectorQuery: { query: Schema.String },
  PressedMultiSelectorEnter: {},
  HighlightedMultiSelector: { isKey: Schema.Boolean },
  PickedMultiSelector: { value: KitSelect.SelectValue },
  ClearedMultiSelector: {},
});

const Trigger = Html.ref("MultiSelectorTrigger", "button");

type Item = KitSelect.SelectItem;

/** What the list draws, in order: runs of options, dividers and sections. */
type Block =
  | { readonly kind: "run"; readonly items: readonly Item[] }
  | { readonly kind: "divider"; readonly key: string }
  | {
      readonly kind: "section";
      readonly key: string;
      readonly title: string | undefined;
      readonly items: readonly Item[];
    };

/** Whether every enabled option drawn is selected, some, or none. */
type SelectAllState = "all" | "some" | "none";

const itemOf = (option: string | MultiSelectorOptionData): Item =>
  typeof option === "string"
    ? { value: option, label: option }
    : {
        value: option.value,
        label: option.label ?? option.value,
        disabled: option.disabled,
      };

/** Every option, sections' included, in order. */
const itemsOf = (options: readonly MultiSelectorOption[]): readonly Item[] =>
  options.flatMap((option) =>
    typeof option !== "string" && "type" in option
      ? option.type === "section"
        ? option.options.map(itemOf)
        : []
      : [itemOf(option)],
  );

const filter = KitCombobox.makeComboboxFilter(LOCALE);

/**
 * The list Astryx draws: each run of options and each section with the
 * values in `first` before the rest, and with a query only the options it
 * matches, no dividers, and no section left empty.
 */
const blocksOf = (
  { options, hasCreate }: HeldProps,
  first: ReadonlySet<string>,
  query: string,
): readonly Block[] => {
  const matches = (item: Item) =>
    query === "" ||
    filter.contains(item.label, query) ||
    (hasCreate && item.value === query.trim());
  const ordered = (items: readonly Item[]) => [
    ...items.filter((item) => first.has(item.value)),
    ...items.filter((item) => !first.has(item.value)),
  ];
  const blocks: Block[] = [];
  let run: Item[] = [];
  const flush = () => {
    if (run.length > 0) blocks.push({ kind: "run", items: ordered(run) });
    run = [];
  };
  options.forEach((option, index) => {
    if (typeof option === "string" || !("type" in option)) {
      const item = itemOf(option);
      if (matches(item)) run.push(item);
      return;
    }
    flush();
    if (option.type === "divider") {
      if (query === "") blocks.push({ kind: "divider", key: String(index) });
      return;
    }
    const items = option.options.map(itemOf).filter(matches);
    if (items.length > 0) {
      blocks.push({
        kind: "section",
        key: String(index),
        title: option.title,
        items: ordered(items),
      });
    }
  });
  flush();
  return blocks;
};

interface Listing {
  readonly blocks: readonly Block[];
  /** Every option drawn, in order. */
  readonly items: readonly Item[];
  readonly selectAll: SelectAllState;
  readonly hasSelectAllRow: boolean;
  /** A query filters the list. */
  readonly isSearching: boolean;
  /** The create row, while the query names no option. */
  readonly create: Item | undefined;
  /** The kit's items: the create and select-all rows, when drawn, and `items`. */
  readonly kitItems: readonly Item[];
}

/** The create row for a query no option's value or, as Astryx's `hasLabel`, label equals. */
const createOf = (props: HeldProps, query: string): Item | undefined => {
  const trimmed = query.trim();
  if (!props.hasCreate || trimmed === "") return undefined;
  const isTaken = itemsOf(props.options).some(
    ({ label, value }) =>
      value === trimmed ||
      (filter.contains(label, trimmed) && filter.contains(trimmed, label)),
  );
  return isTaken
    ? undefined
    : { value: `${CREATE}${trimmed}`, label: `Create "${trimmed}"` };
};

const listingOf = (props: HeldProps, model: HeldModel): Listing => {
  const query = props.hasSearch ? model.query : "";
  const blocks = blocksOf(
    props,
    new Set(model.open ? model.first : props.value),
    query,
  );
  const items = blocks.flatMap((block) =>
    block.kind === "divider" ? [] : block.items,
  );
  const chosen = new Set(props.value);
  const enabled = items.filter((item) => item.disabled !== true);
  const picked = enabled.filter((item) => chosen.has(item.value)).length;
  const hasSelectAllRow = props.hasSelectAll && items.length > 0;
  const create = createOf(props, query);
  return {
    blocks,
    items,
    selectAll:
      enabled.length > 0 && picked === enabled.length
        ? "all"
        : picked > 0
          ? "some"
          : "none",
    hasSelectAllRow,
    isSearching: query !== "",
    create,
    kitItems: [
      ...(create === undefined ? [] : [create]),
      ...(hasSelectAllRow
        ? [{ value: SELECT_ALL, label: props.selectAllLabel }]
        : []),
      ...items,
    ],
  };
};

const valuesOf = (value: KitSelect.SelectValue): readonly string[] =>
  value === null ? [] : typeof value === "string" ? [value] : value;

/**
 * The selection a kit pick asks for. The kit toggles the picked row's value;
 * the select-all row's selects every enabled option drawn, or, when all are
 * selected, clears them and keeps the rest.
 */
const pickedValue = (
  props: HeldProps,
  model: HeldModel,
  values: readonly string[],
): readonly string[] => {
  if (!values.includes(SELECT_ALL)) return values;
  const listing = listingOf(props, model);
  const enabled = listing.items
    .filter((item) => item.disabled !== true)
    .map((item) => item.value);
  if (listing.selectAll === "all") {
    const cleared = new Set(enabled);
    return props.value.filter((value) => !cleared.has(value));
  }
  const kept = new Set(props.value);
  return [...props.value, ...enabled.filter((value) => !kept.has(value))];
};

/**
 * The kit's `Select` with `multiple`, or with `hasSearch` its `Combobox`
 * with `multiple` and `inputInPopup`, holding `open`, the query and the
 * values selected at opening in its Model. Its parts are the ones both kit
 * lists share, `box`, the id the popup lines up with, `clear`, the clear
 * button, `search`, the combobox's input and empty parts with `hasSearch`,
 * and the listing.
 */
const HeldMultiSelector = Html.component({
  name: "AstryxMultiSelector",
  props: HeldProps,
  model: HeldModel,
  message: MultiSelectorMessage,
  events: MultiSelectorEvents,
  restore: false,
}).make({
  init: () => ({ open: false, query: "", first: [], isKeyHighlight: false }),
  update: {
    RequestedOpenMultiSelector: ($) =>
      $.props.readOnly === true
        ? $.model
        : $.evolve({ open: true, first: $.props.value }),
    RequestedCloseMultiSelector: ($) => $.evolve({ open: false }),
    RequestedMultiSelectorQuery: ($, { query }) => $.evolve({ query }),
    PressedMultiSelectorEnter: ($) => $.model,
    HighlightedMultiSelector: ($, { isKey }) =>
      $.evolve({ isKeyHighlight: isKey }),
    PickedMultiSelector: ($, { value }) => {
      const values = valuesOf(value);
      const query = values
        .find((next) => next.startsWith(CREATE))
        ?.slice(CREATE.length);
      return $.emit(
        query === undefined
          ? MultiSelectorEvents.Picked({
              value: pickedValue($.props, $.model, values),
            })
          : MultiSelectorEvents.Created({
              value: $.props.value.includes(query)
                ? $.props.value
                : [...$.props.value, query],
              query,
            }),
      );
    },
    // The clear button leaves with the selection, and would take focus along.
    ClearedMultiSelector: ($) =>
      $.emit(MultiSelectorEvents.Picked({ value: [] })).run(
        HtmlCommand.Focus.make({ ref: Trigger }).pipe(Command.asNoop),
      ),
  },
  parts: (p, model) => {
    const {
      options: _options,
      hasSearch,
      hasSelectAll: _hasSelectAll,
      selectAllLabel: _selectAllLabel,
      hasCreate,
      hasClear,
      value,
      ...props
    } = p.props;
    const box = p.id("box");
    const listing = listingOf(p.props, model);
    const open = model.open && props.readOnly !== true;
    const clear = p.part("button", (b) =>
      b
        .attr("type", "button")
        .on("click", () => MultiSelectorMessage.ClearedMultiSelector()),
    );
    const placement = {
      side: "bottom",
      align: "start",
      // Off the box, Astryx's offset, `--spacing-1`, and gutter.
      sideOffset: 4,
      collisionPadding: LAYER_GUTTER,
      anchor: box,
      modal: false,
    } as const;
    const shared = {
      RequestedOpen: () => MultiSelectorMessage.RequestedOpenMultiSelector(),
      RequestedClose: () => MultiSelectorMessage.RequestedCloseMultiSelector(),
      Picked: ({ value: next }: { readonly value: KitSelect.SelectValue }) =>
        MultiSelectorMessage.PickedMultiSelector({ value: next }),
      Settled: () => undefined,
    };
    if (hasSearch) {
      return p.child(KitCombobox.Combobox, {
        props: {
          ...props,
          ...placement,
          open,
          inputValue: model.query,
          items: listingOf(p.props, { ...model, query: "" }).kitItems,
          filteredItems: listing.kitItems,
          value,
          multiple: true,
          inputInPopup: true,
          autoHighlight: hasCreate,
          locale: LOCALE,
        },
        onEmit: {
          ...shared,
          // "none" is an Enter keyup with no row highlighted, which the Enter
          // that opened the list also sends: focus has moved to the search.
          // Astryx's Enter leaves the list open there.
          RequestedClose: ({ reason }) =>
            reason === "none" ? undefined : shared.RequestedClose(),
          RequestedInputValue: ({ inputValue }) =>
            MultiSelectorMessage.RequestedMultiSelectorQuery({
              query: inputValue,
            }),
          Highlighted: ({ reason }) =>
            MultiSelectorMessage.HighlightedMultiSelector({
              isKey: reason === "keyboard",
            }),
        },
        parts: (combobox) => ({
          ...listing,
          box,
          clear,
          open: combobox.open,
          highlighted: combobox.highlighted,
          isKeyHighlight: model.isKeyHighlight,
          label: combobox.label,
          trigger: p.part(combobox.trigger, (b) => b.ref(Trigger)),
          positioner: p.part(combobox.positioner, (b) =>
            open ? b.onMount(HoldPopupLayer()) : b,
          ),
          popup: combobox.popup,
          list: combobox.list,
          item: combobox.item,
          group: combobox.group,
          groupLabel: combobox.groupLabel,
          search: {
            // The kit leaves both keys to the browser: Enter with no row
            // highlighted would submit the form around the selector, and
            // Shift+Tab would move focus in the box with the list still open.
            // Closing returns focus to the trigger, as the kit's select does.
            input: p.part(keepInputKeys(combobox.input, { open }), (b) =>
              b.on(
                "keydown",
                ({ alt, composing, ctrl, key, meta, shift }) => {
                  if (composing) return undefined;
                  if (key === "Enter") {
                    return MultiSelectorMessage.PressedMultiSelectorEnter();
                  }
                  return key === "Tab" && shift && !alt && !ctrl && !meta
                    ? MultiSelectorMessage.RequestedCloseMultiSelector()
                    : undefined;
                },
                { preventDefault: true },
              ),
            ),
            empty: combobox.empty,
          },
        }),
      });
    }
    const canClearByKey =
      hasClear && !model.open && value.length > 0 && props.readOnly !== true;
    return p.child(KitSelect.Select, {
      props: {
        ...props,
        ...placement,
        open,
        items: listing.kitItems,
        value,
        multiple: true,
        alignItemWithTrigger: false,
      },
      onEmit: shared,
      parts: (select) => ({
        ...listing,
        box,
        clear,
        open: select.open,
        highlighted: select.highlighted,
        isKeyHighlight: false,
        label: select.label,
        trigger: p.part(select.trigger, (b) =>
          b
            .ref(Trigger)
            .on(
              "keydown",
              ({ key }) =>
                canClearByKey && (key === "Delete" || key === "Backspace")
                  ? MultiSelectorMessage.ClearedMultiSelector()
                  : undefined,
              { preventDefault: true },
            ),
        ),
        positioner: p.part(select.positioner, (b) =>
          open ? b.onMount(HoldPopupLayer()) : b,
        ),
        popup: select.popup,
        list: select.list,
        item: select.item,
        group: select.group,
        groupLabel: select.groupLabel,
        search: undefined,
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
  /** A first row that selects every enabled option drawn, or none. */
  readonly hasSelectAll?: boolean | undefined;
  /** The select-all row's label; "Select all" by default. */
  readonly selectAllLabel?: string | undefined;
  /** A search field at the top of the list, which filters it. */
  readonly hasSearch?: boolean | undefined;
  /** With `hasSearch`, a `Create "<query>"` row first while no option's label or value is the query. */
  readonly hasCreate?: boolean | undefined;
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
  /**
   * A button in the box that clears the selection. Without `hasSearch`,
   * Delete and Backspace on the closed trigger clear it too.
   */
  readonly hasClear?: boolean | undefined;
}

export interface MultiSelectorOptions<M> extends MultiSelectorLookProps {
  /** Names the instance under its parent; two selectors there each need one. */
  readonly key?: string | undefined;
  /** The kit's props and `Field`'s `invalid`. */
  readonly props: MultiSelectorProps & {
    readonly invalid?: boolean | undefined;
  };
  /** `Picked`, the whole new selection, and `Created`. */
  readonly onEmit?: HeldOptions<M>["onEmit"];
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
    reason: "`props.value`, the kit's `value` with `multiple`.",
  },
  onChange: { rule: "kit-owns-it", reason: "`Picked`, after the kit's." },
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

/**
 * The list's rows: the create row, the select-all row, the options, dividers
 * and sections.
 */
const rows = <M>(
  h: Html.H<M>,
  options: MultiSelectorOptions<M>,
  parts: Parts<M>,
) => {
  const size = options.size ?? "md";
  const chosen = new Set(options.props.value);
  const isEnd = options.indicatorPosition === "end";
  const idKey = options.key ?? options.label;
  // The create row is a plain labelled option, never selected, with no
  // checkbox, as Astryx's.
  const row = (item: Item, kind: "option" | "select-all" | "create") => {
    const isSelectAll = kind === "select-all";
    const isSelected = isSelectAll
      ? parts.selectAll === "all"
      : kind === "option" && chosen.has(item.value);
    const isDisabled = item.disabled === true;
    const isHighlighted = parts.highlighted === item.value;
    const checkbox =
      kind !== "create" &&
      withStyleX(elementOf(h, "div"), [
        styles.checkbox,
        isEnd && styles.checkboxEnd,
      ])
        .attr("inert", "")
        .children(
          CheckboxInput(h, {
            key: `${idKey}-${item.value}`,
            label: "",
            isLabelHidden: true,
            size: size === "lg" ? "md" : size,
            props: {
              checked: isSelected,
              indeterminate: isSelectAll && parts.selectAll === "some",
              disabled: isDisabled,
            },
          }),
        );
    const base = withStyleX(
      withThemeProps(
        parts.item({ element: elementOf(h, "div"), value: item.value }),
        "multi-selector-option",
        {
          size,
          selectAll: isSelectAll ? "select-all" : undefined,
          highlighted: isHighlighted ? "highlighted" : undefined,
          selected: isSelected ? "selected" : undefined,
          disabled: isDisabled ? "disabled" : undefined,
        },
      ),
      [
        styles.item,
        isSelectAll ? selectAllSizeStyles[size] : itemSizeStyles[size],
        isSelectAll && styles.selectAll,
        isHighlighted && styles.itemHighlighted,
        isHighlighted && parts.isKeyHighlight && styles.itemKeyboardHighlighted,
        styles.itemFocusVisible,
        isDisabled && styles.itemDisabled,
      ],
    );
    // The kit never selects the select-all row's own value.
    const named = isSelectAll
      ? base
          .attr("aria-selected", isSelected ? "true" : "false")
          .attr(
            "aria-label",
            parts.selectAll === "some"
              ? `${item.label}, partially selected`
              : undefined,
          )
      : base;
    return named.children(
      !isEnd && checkbox,
      withStyleX(elementOf(h, "span"), styles.itemLabel).children(item.label),
      isEnd && checkbox,
    );
  };
  // A create row is a result of its own, so the empty state stays out.
  if (parts.items.length === 0 && parts.create === undefined) {
    const text = parts.isSearching
      ? (options.emptySearchText ?? "No results found")
      : (options.emptyText ?? "No options");
    const empty = withThemeProps(
      elementOf(h, "div"),
      "multi-selector-empty-state",
      {},
    );
    return [
      withStyleX(
        parts.search === undefined ? empty : parts.search.empty(empty),
        styles.emptyState,
      ).children(text),
    ];
  }
  return [
    parts.create !== undefined && row(parts.create, "create"),
    parts.hasSelectAllRow &&
      row(
        { value: SELECT_ALL, label: options.selectAllLabel ?? "Select all" },
        "select-all",
      ),
    ...parts.blocks.flatMap((block) => {
      if (block.kind === "divider") {
        return Divider(h, { xstyle: styles.divider })
          .attr("aria-hidden", "true")
          .key(`divider-${block.key}`);
      }
      const items = block.items.map((item) => row(item, "option"));
      return block.kind === "run" || block.title === undefined
        ? items
        : parts
            .group({ element: elementOf(h, "div"), group: block.key })
            .children(
              withStyleX(
                withThemeProps(
                  parts.groupLabel({
                    element: elementOf(h, "div"),
                    group: block.key,
                  }),
                  "multi-selector-section-heading",
                  {},
                ),
                styles.sectionHeading,
              ).children(block.title),
              ...items,
            );
    }),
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
  const labels = new Map(
    itemsOf(options.options).map((item) => [item.value, item.label]),
  );
  const selected = props.value.map((value) => ({
    value,
    label: labels.get(value) ?? value,
  }));
  return HeldMultiSelector(h, {
    key: options.key,
    props: {
      ...props,
      disabled: props.disabled === true || group?.isDisabled === true,
      required: props.required ?? isRequired,
      options: options.options,
      hasSearch,
      hasSelectAll: options.hasSelectAll === true,
      selectAllLabel: options.selectAllLabel ?? "Select all",
      // Astryx offers nothing while loading: a label about to arrive is not new.
      hasCreate:
        hasSearch && options.hasCreate === true && options.isLoading !== true,
      hasClear: options.hasClear === true,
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
          name,
          boxXstyle,
        }) => {
          const isReadOnly = props.readOnly === true && !isDisabled;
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
            ).children(rows(h, options, parts)),
          );
          const popup = withStyleX(
            withThemeProps(
              parts.popup(elementOf(h, "div")),
              "multi-selector-popup",
              {},
            ),
            [surfaceStyles.surface, surfaceStyles.edge, layerAnimations.below],
          ).children(
            parts.search === undefined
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
                      withStyleX(
                        parts.search.input(h.input),
                        searchStyles.input,
                      )
                        .attr("type", "text")
                        .attr("aria-label", "Search options")
                        .attr(
                          "placeholder",
                          options.searchPlaceholder ?? "Search…",
                        )
                        .attr("enterkeyhint", "search")
                        .attr("autocorrect", "off"),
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
                parts
                  .trigger(member(h.button.attr("aria-label", name)))
                  .key("trigger"),
                [styles.trigger, isReadOnly && styles.readOnly],
              ).children(
                withStyleX(elementOf(h, "span"), styles.content).children(
                  display(h, options, selected),
                ),
              ),
              options.isLoading === true &&
                Spinner(h, { size: "sm" }).attr("aria-hidden", "true"),
              options.hasClear === true &&
                selected.length > 0 &&
                !isDisabled &&
                !isReadOnly &&
                clearButton(
                  h,
                  `Clear all ${options.label}`,
                  parts.clear(elementOf(h, "button")),
                ),
              indicator,
              isReadOnly
                ? null
                : parts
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
