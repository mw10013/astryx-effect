// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Typeahead`, its look ported from Astryx 0.7.23
 * `Typeahead/Typeahead.tsx`, `Typeahead/BaseTypeahead.tsx`,
 * `Typeahead/TypeaheadItem.tsx`, `Field/InputClearButton.tsx` and
 * `Popover/usePopover.tsx`, and drawn on the kit's `Combobox`. The field
 * around it, its label, description and message box, is `field.ts`'s.
 *
 * The behavior is the kit's, as `effect/ui/kit/Combobox` documents it: the
 * filtering, the keyboard, the popup, the clear button and the form inputs.
 * Astryx's `searchSource` is the kit's `props.items`, filtered by the kit's
 * `contains` matcher as Astryx's `createStaticSource` filters, and its one
 * event is the kit's `Picked`. The kit's `Typeahead` is the type-to-jump
 * buffer of a list, not a search field, so the port is not drawn on it.
 *
 * The kit's combobox is controlled. No caller decides when the list opens or
 * what the input holds, so this one keeps `open` and the input's text in its
 * own Model and grants every request, as `Selector` does, except to open while
 * read-only, and to close on an Enter with no row highlighted: Astryx's list
 * stays open there. Enter submits a form only while the list is closed, the
 * text is no query and no token shows, or while the field is read-only.
 *
 * A selected value shows as Astryx's token over the input. Pressing the field,
 * typing or opening the list edits the value: the token goes and the input
 * shows the text. Enter on the token opens the list, unless the field is
 * read-only. Picking an item or leaving the field shows the token again. Each
 * new list highlights its first item, so Enter picks it, as Astryx's does. With
 * `hasEntriesOnFocus`, an empty field opens its list on focus, and a press
 * opens it at any length; without it the list opens from `minQueryLength`
 * characters.
 *
 * Unlike Astryx's, a disabled field is natively `disabled`, as the kit makes
 * it, so it leaves the tab order. The token is not its own tab stop: focus
 * stays on the input under it, so Backspace on the token edits the text
 * rather than clearing the value. Escape on a closed field shows the token
 * again, as Astryx's does, and closes a dialog around the field, where the
 * kit's clears the value. Enter on text that is only spaces clears the value
 * before it submits, since the field shows none.
 *
 * Left out: async and debounced search (`debounceMs`, the busy spinner);
 * `renderItem` and item icons or descriptions; group headings; the `menu` slot;
 * selecting the text when editing starts; `disabledMessage` and `labelTooltip`;
 * `statusVariant: 'tooltip'`, which hides the status message behind hover and
 * focus; use `attached` or `detached` (#146).
 */

import { layerAnimations } from "@astryxdesign/core/Layer/layerAnimations.stylex";
import { layerTextReset } from "@astryxdesign/core/Layer/layerTextReset.stylex";
import {
  borderVars,
  colorVars,
  fontWeightVars,
  radiusVars,
  shadowVars,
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
import * as KitCombobox from "effect/ui/kit/Combobox";
import * as UiSchema from "effect/ui/UiSchema";

import { Button } from "./Button.ts";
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
import { surfaceEdgeStyles } from "./surfaceEdge.ts";
import { Token } from "./Token.ts";

export type TypeaheadSize = "sm" | "md" | "lg";
export type TypeaheadStatusType = FieldStatusType;
export type TypeaheadLookStatusType = FieldLookStatusType;
export type TypeaheadStatusVariant = FieldStatusVariant;

const COARSE = "@media (pointer: coarse)";
const IOS = "@supports (-webkit-touch-callout: none)";

// Copied from Astryx 0.7.23 `Typeahead/Typeahead.tsx`.
const styles = stylex.create({
  wrapper: {
    position: "relative",
    gap: spacingVars["--spacing-1"],
    paddingBlock: `calc(${spacingVars["--spacing-1"]} - 1px)`,
    cursor: {
      default: "text",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
  },
  endLane: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-1"],
    marginInlineStart: "auto",
  },
  contentLane: {
    position: "relative",
    display: "flex",
    alignItems: "center",
    alignSelf: "stretch",
    flex: 1,
    minWidth: 0,
  },
  // Astryx's input takes no pointer here; this one does, since a press
  // through the token on it is what starts editing.
  inputHidden: {
    opacity: 0,
  },
  tokenOverlay: {
    position: "absolute",
    insetBlockStart: 0,
    insetInlineStart: `calc(-1 * (${spacingVars["--spacing-1"]} - 1px))`,
    insetInlineEnd: 0,
    width: "fit-content",
    marginBlock: 0,
    marginInlineStart: 0,
    marginInlineEnd: "auto",
    pointerEvents: "none",
  },
});

// Copied from Astryx 0.7.23 `Typeahead/Typeahead.tsx`.
const wrapperSizeStyles = stylex.create({
  sm: { minHeight: sizeVars["--size-element-sm"] },
  md: { minHeight: sizeVars["--size-element-md"] },
  lg: { minHeight: sizeVars["--size-element-lg"] },
});

// Copied from Astryx 0.7.23 `Typeahead/BaseTypeahead.tsx`: the input, which
// `Tokenizer` draws too.
export const typeaheadInputStyles = stylex.create({
  input: {
    display: "block",
    flex: 1,
    minWidth: "60px",
    borderWidth: 0,
    borderStyle: "none",
    padding: 0,
    fontFamily: typographyVars["--font-family-body"],
    fontSize: {
      default: typeScaleVars["--text-body-size"],
      [COARSE]: {
        [IOS]: `max(1rem, ${typeScaleVars["--text-body-size"]})`,
      },
    },
    lineHeight: typeScaleVars["--text-body-leading"],
    color: colorVars["--color-text-primary"],
    backgroundColor: "transparent",
    outline: "none",
    "::placeholder": {
      color: colorVars["--color-text-secondary"],
    },
  },
  disabled: {
    cursor: "default",
  },
});

// Copied from Astryx 0.7.23 `Typeahead/BaseTypeahead.tsx`.
const baseStyles = stylex.create({
  dropdown: {
    boxSizing: "border-box",
    maxHeight: "min(300px, var(--available-height))",
    overflowY: "auto",
    padding: spacingVars["--spacing-1"],
  },
  item: {
    boxSizing: "border-box",
    display: "flex",
    alignItems: "center",
    width: "100%",
    padding: spacingVars["--spacing-2"],
    borderRadius: radiusVars["--radius-element"],
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    outline: "none",
    backgroundColor: "transparent",
    borderWidth: 0,
    borderStyle: "none",
    textAlign: "start",
  },
  itemHighlighted: {
    backgroundColor: colorVars["--color-overlay-hover"],
    outlineColor: {
      default: null,
      "@media (forced-colors: active)": "Highlight",
    },
    outlineStyle: {
      default: null,
      "@media (forced-colors: active)": "solid",
    },
    outlineWidth: {
      default: null,
      "@media (forced-colors: active)": borderVars["--border-width"],
    },
  },
  itemSelected: {
    fontWeight: fontWeightVars["--font-weight-medium"],
  },
  itemContent: {
    display: "flex",
    flex: 1,
    minWidth: 0,
    overflow: "hidden",
  },
  emptyState: {
    padding: spacingVars["--spacing-3"],
    textAlign: "center",
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    color: colorVars["--color-text-secondary"],
  },
});

// Copied from Astryx 0.7.23 `Typeahead/BaseTypeahead.tsx`.
const itemSizeStyles = stylex.create({
  sm: {
    paddingBlock: spacingVars["--spacing-1"],
    paddingInline: spacingVars["--spacing-2"],
  },
  md: {
    paddingBlock: spacingVars["--spacing-1-5"],
  },
  lg: {
    paddingBlock: spacingVars["--spacing-2"],
  },
});

// Copied from Astryx 0.7.23 `Typeahead/TypeaheadItem.tsx`, with
// `BaseTypeahead`'s `defaultItem`.
const itemStyles = stylex.create({
  container: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-2"],
    minHeight: 0,
    minWidth: 0,
    width: "100%",
  },
  content: {
    display: "flex",
    flexDirection: "column",
    flex: 1,
    minWidth: 0,
  },
  label: {
    fontSize: typeScaleVars["--text-label-size"],
    lineHeight: typeScaleVars["--text-label-leading"],
    fontWeight: fontWeightVars["--font-weight-normal"],
    color: colorVars["--color-text-primary"],
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
});

// Astryx's selected item's check, `<Icon icon="check" color="primary">`.
const checkStyles = stylex.create({
  primary: { color: colorVars["--color-icon-primary"] },
});

// Copied from Astryx 0.7.23 `Field/InputClearButton.tsx`, without its
// pointer-only hit area.
const clearStyles = stylex.create({
  button: {
    height: "20px",
    flexShrink: 0,
  },
});

// Copied from Astryx 0.7.23 `Popover/usePopover.tsx`: the popover's surface.
// Its `minWidth` is the field's width, as Astryx's `anchor-size(width)`.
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
  inputValue: _inputValue,
  ...propsFields
} = KitCombobox.ComboboxProps.fields;

/** The kit's `ComboboxProps` without `open` and `inputValue`, which the field holds. */
export const TypeaheadProps = Schema.Struct({
  ...propsFields,
  hasEntriesOnFocus: Schema.optional(Schema.Boolean),
  minQueryLength: Schema.optional(Schema.Number),
});
export type TypeaheadProps = typeof TypeaheadProps.Type;

/** What the field emits: the kit's `Picked`. */
export const TypeaheadEvents = UiSchema.TaggedEnum({
  Picked: {
    value: KitCombobox.ComboboxValue,
    reason: KitCombobox.ComboboxChangeReason,
  },
});

const TypeaheadMessage = UiSchema.TaggedEnum({
  RequestedOpenTypeahead: {},
  RequestedCloseTypeahead: {},
  PickedTypeahead: {
    value: KitCombobox.ComboboxValue,
    reason: KitCombobox.ComboboxChangeReason,
  },
  RequestedInputValueTypeahead: {
    inputValue: Schema.String,
    reason: KitCombobox.ComboboxChangeReason,
  },
  FocusedTypeahead: {},
  PressedTypeahead: {},
  EndedTypeaheadEdit: {},
  PressedTypeaheadEnter: {},
  SubmittedBlankTypeahead: {},
});

const labelOf = (props: TypeaheadProps): string => {
  const { value } = props;
  return typeof value === "string"
    ? (props.items.find((item) => item.value === value)?.label ?? "")
    : "";
};

const Input = Html.ref("TypeaheadInput", "input");

const TypeaheadModel = Schema.Struct({
  open: Schema.Boolean,
  inputValue: Schema.String,
  isEditing: Schema.Boolean,
});

const isListOpen = (
  props: TypeaheadProps,
  model: typeof TypeaheadModel.Type,
): boolean =>
  model.open &&
  props.readOnly !== true &&
  (props.hasEntriesOnFocus === true ||
    model.inputValue.length >= (props.minQueryLength ?? 1));

/**
 * The kit's `Combobox` with `open`, the input's text, and whether the value
 * is being edited in its Model. It passes `Picked` on. Its parts are the
 * kit's, its `inputGroup` the bordered box, and `showToken`.
 */
const HeldTypeahead = Html.component({
  name: "AstryxTypeahead",
  props: TypeaheadProps,
  model: TypeaheadModel,
  message: TypeaheadMessage,
  events: TypeaheadEvents,
  restore: false,
}).make({
  init: ({ props }) => ({
    open: false,
    inputValue: labelOf(props),
    isEditing: false,
  }),
  update: {
    RequestedOpenTypeahead: ($) =>
      $.props.readOnly === true
        ? $.model
        : $.evolve({ open: true, isEditing: true }),
    RequestedCloseTypeahead: ($) => $.evolve({ open: false }),
    PickedTypeahead: ($, { value, reason }) =>
      $.evolve({ isEditing: false }).emit(
        TypeaheadEvents.Picked({ value, reason }),
      ),
    RequestedInputValueTypeahead: ($, { inputValue, reason }) =>
      $.evolve({
        inputValue,
        isEditing: reason === "input-change" || $.model.isEditing,
      }),
    FocusedTypeahead: ($) =>
      $.props.hasEntriesOnFocus === true &&
      $.props.readOnly !== true &&
      labelOf($.props) === ""
        ? $.evolve({ open: true, isEditing: true })
        : $.model,
    PressedTypeahead: ($) => $.evolve({ isEditing: true }),
    // An open list's text stays while the list fades; the kit then resets it.
    EndedTypeaheadEdit: ($) =>
      $.evolve({
        open: false,
        isEditing: false,
        inputValue: isListOpen($.props, $.model)
          ? $.model.inputValue
          : labelOf($.props),
      }),
    PressedTypeaheadEnter: ($) => $.model,
    SubmittedBlankTypeahead: ($) =>
      $.emit(
        TypeaheadEvents.Picked({ value: null, reason: "input-clear" }),
      ).run(
        HtmlCommand.RequestSubmit.make({ ref: Input }).pipe(Command.asNoop),
      ),
  },
  parts: (p, model) => {
    const {
      hasEntriesOnFocus,
      minQueryLength: _minQueryLength,
      ...props
    } = p.props;
    const label = labelOf(p.props);
    const showToken = label !== "" && !model.isEditing;
    const open = isListOpen(p.props, model);
    const isBlank = model.inputValue.trim() === "";
    return p.child(KitCombobox.Combobox, {
      props: {
        ...props,
        open,
        inputValue: model.inputValue,
        openOnInputClick: hasEntriesOnFocus === true,
        side: props.side ?? "bottom",
        align: props.align ?? "start",
        sideOffset: props.sideOffset ?? 4,
        collisionPadding: props.collisionPadding ?? LAYER_GUTTER,
      },
      onEmit: {
        RequestedOpen: () => TypeaheadMessage.RequestedOpenTypeahead(),
        // "none" is an Enter keyup with no row highlighted, where Astryx's
        // Enter leaves the list open.
        RequestedClose: ({ reason }) =>
          reason === "none"
            ? undefined
            : TypeaheadMessage.RequestedCloseTypeahead(),
        Picked: ({ value, reason }) =>
          TypeaheadMessage.PickedTypeahead({ value, reason }),
        RequestedInputValue: ({ inputValue, reason }) =>
          TypeaheadMessage.RequestedInputValueTypeahead({ inputValue, reason }),
        Highlighted: () => undefined,
        Settled: () => undefined,
      },
      parts: (combobox) => {
        // Apart from the Enter handler below, which cancels its key: a dialog
        // around the field takes this Escape too.
        const escapable = p.part(keepInputKeys(combobox.input, { open }), (b) =>
          b.on("keydown", ({ composing, key }) =>
            key === "Escape" && !open && !composing
              ? TypeaheadMessage.EndedTypeaheadEdit()
              : undefined,
          ),
        );
        return {
          ...combobox,
          showToken,
          positioner: p.part(combobox.positioner, (b) =>
            open ? b.onMount(HoldPopupLayer()) : b,
          ),
          inputGroup: p.part(combobox.inputGroup, (b) =>
            b
              .on("focusin", () => TypeaheadMessage.FocusedTypeahead())
              .on("focusout", ({ within }) =>
                within ? undefined : TypeaheadMessage.EndedTypeaheadEdit(),
              )
              .on("click", () =>
                showToken ? TypeaheadMessage.PressedTypeahead() : undefined,
              ),
          ),
          // The kit leaves an Enter with no row highlighted to the browser,
          // which would submit the form around the field. So would an Enter on a
          // query too short to open the list, with the value it doesn't show.
          input: p.part(escapable, (b) =>
            b.ref(Input).on(
              "keydown",
              ({ composing, key }) => {
                if (key !== "Enter" || composing) return undefined;
                if (open) return TypeaheadMessage.PressedTypeaheadEnter();
                if (props.readOnly === true) return undefined;
                if (showToken) return TypeaheadMessage.RequestedOpenTypeahead();
                if (!model.isEditing || model.inputValue === label) {
                  return undefined;
                }
                if (!isBlank) return TypeaheadMessage.PressedTypeaheadEnter();
                return label === ""
                  ? undefined
                  : TypeaheadMessage.SubmittedBlankTypeahead();
              },
              { preventDefault: true },
            ),
          ),
        };
      },
    });
  },
});

type HeldOptions<M> = Parameters<typeof HeldTypeahead<M>>[1];

/** The props that draw the field, with Astryx's names and values. */
export interface TypeaheadLookProps extends FieldLookProps {
  /** `md` by default. */
  readonly size?: TypeaheadSize | undefined;
  /** The glyph drawn before the input, such as `svg(Search)`. */
  readonly startIcon?: Glyph | undefined;
  /** The button that clears the value; `true` by default. */
  readonly hasClear?: boolean | undefined;
  /** The list's text when nothing matches; "No results found" by default. */
  readonly emptySearchText?: string | undefined;
  /** Opens the list on focus, before anything is typed. */
  readonly hasEntriesOnFocus?: boolean | undefined;
  /** The text's length before the list opens; 1 by default. */
  readonly minQueryLength?: number | undefined;
  /** The most items the list draws; 10 by default. */
  readonly maxMenuItems?: number | undefined;
  /** Focuses the input once it is drawn. */
  readonly hasAutoFocus?: boolean | undefined;
}

export interface TypeaheadOptions<M> extends TypeaheadLookProps {
  /** Names the instance under its parent; two fields there each need one. */
  readonly key?: string | undefined;
  /** The kit's props, `open` and `inputValue` aside, and `Field`'s `invalid`. */
  readonly props: Omit<
    TypeaheadProps,
    "hasEntriesOnFocus" | "minQueryLength"
  > & { readonly invalid?: boolean | undefined };
  /** The kit's `Picked`. */
  readonly onEmit?: HeldOptions<M>["onEmit"];
  /** The kit's error part while `props.invalid`; "Invalid value", hidden, when left out. */
  readonly error?: string | undefined;
  /**
   * The `InputGroup` the field sits in, which its members callback hands
   * over. The group then draws the label, description and message, and the
   * field draws only its bordered box and popup, joined to its neighbours.
   */
  readonly inputGroup?: InputGroupMember | undefined;
}

export const TypeaheadOmittedProps = {
  searchSource: {
    rule: "kit-owns-it",
    reason:
      "The kit's `props.items`, which its `contains` matcher filters; props hold no functions.",
  },
  value: { rule: "kit-owns-it", reason: "The kit's `props.value`." },
  onChange: { rule: "kit-owns-it", reason: "The kit's `Picked`." },
  placeholder: {
    rule: "kit-owns-it",
    reason: "The kit's `props.placeholder`.",
  },
  isDisabled: {
    rule: "kit-owns-it",
    reason: "The kit's and `Field`'s `props.disabled`.",
  },
  disabledMessage: {
    rule: "out-of-scope",
    reason: "A tooltip on the field, which no caller in the app shows.",
  },
  labelTooltip: {
    rule: "out-of-scope",
    reason: "A tooltip beside the label, which no caller in the app shows.",
  },
  renderItem: {
    rule: "react-runtime",
    reason: "A React render function; an item draws its `label`.",
  },
  debounceMs: {
    rule: "out-of-scope",
    reason:
      "The delay before an async search; the kit filters `items` as the text changes.",
  },
  onChangeQuery: {
    rule: "out-of-scope",
    reason: "The text is the field's own; no caller in the app reads it.",
  },
  onOpenChange: {
    rule: "out-of-scope",
    reason:
      "Whether the list shows is the field's own; no caller in the app reads it.",
  },
  menu: {
    rule: "react-runtime",
    reason:
      "A React render function around the list, or a dialog in its place.",
  },
  handleRef: sharedOmissions.ref,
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
  onKeyDown: {
    rule: "kit-owns-it",
    reason: "The kit's combobox owns the input's keys.",
  },
} satisfies OmittedProps;

type ComboboxParts<M> = Parameters<
  NonNullable<Parameters<typeof KitCombobox.Combobox<M>>[1]["view"]>
>[0];

/**
 * Astryx's `BaseTypeahead` popup, which `Tokenizer` draws too: the matches
 * under the field, a check on the selected one, and the empty text.
 */
export const typeaheadPopup = <M>(
  h: Html.H<M>,
  combobox: Pick<
    ComboboxParts<M>,
    "positioner" | "popup" | "list" | "items" | "highlighted" | "item" | "empty"
  >,
  options: {
    readonly size: TypeaheadSize;
    readonly selected: KitCombobox.ComboboxValue | undefined;
    readonly emptySearchText: string | undefined;
  },
) => {
  const { size } = options;
  return combobox
    .positioner(
      withStyleX(elementOf(h, "div"), [
        layerTextReset.reset,
        positionerStyles.base,
      ]),
    )
    .children(
      withStyleX(
        withThemeProps(
          combobox.popup(elementOf(h, "div")),
          "typeahead-popup",
          {},
        ),
        [
          surfaceEdgeStyles.edgeWithFocusRing,
          surfaceStyles.surface,
          layerAnimations.below,
        ],
      ).children(
        withStyleX(
          withThemeProps(
            combobox.list(elementOf(h, "div")),
            "typeahead-dropdown",
            {},
          ),
          baseStyles.dropdown,
        )
          .attr("aria-label", "Search results")
          .children(
            combobox.items.map((item) => {
              const isSelected = item.value === options.selected;
              const isHighlighted = combobox.highlighted === item.value;
              return withStyleX(
                withThemeProps(
                  combobox.item({
                    element: elementOf(h, "div"),
                    value: item.value,
                  }),
                  "typeahead-option",
                  {
                    size,
                    highlighted: isHighlighted ? "highlighted" : undefined,
                    selected: isSelected ? "selected" : undefined,
                  },
                ),
                [
                  baseStyles.item,
                  itemSizeStyles[size],
                  isHighlighted && baseStyles.itemHighlighted,
                  isSelected && baseStyles.itemSelected,
                ],
              ).children(
                withStyleX(
                  elementOf(h, "span"),
                  baseStyles.itemContent,
                ).children(
                  withStyleX(
                    withThemeProps(elementOf(h, "div"), "typeahead-item", {}),
                    itemStyles.container,
                  ).children(
                    withStyleX(
                      elementOf(h, "div"),
                      itemStyles.content,
                    ).children(
                      withStyleX(
                        elementOf(h, "span"),
                        itemStyles.label,
                      ).children(item.label),
                    ),
                  ),
                ),
                isSelected &&
                  Icon(h, {
                    icon: "check",
                    xstyle: checkStyles.primary,
                    size: "sm",
                  }),
              );
            }),
            withStyleX(
              withThemeProps(
                combobox.empty(elementOf(h, "div")),
                "typeahead-empty-state",
                {},
              ),
              combobox.items.length === 0 && baseStyles.emptyState,
            ).children(options.emptySearchText ?? "No results found"),
          ),
      ),
    );
};

const flag = (on: boolean) => (on ? "" : undefined);

/**
 * A labelled search field with Astryx's look: the label, the description
 * when there is one, the bordered box with the input, the selected value's
 * token and the clear button, the message box, and the popup of matches.
 * The field keeps whether its list is open and its text, so a view that
 * draws several gives each a `key`.
 */
export const Typeahead = <M>(h: Html.H<M>, options: TypeaheadOptions<M>) => {
  const group = options.inputGroup;
  const size = options.size ?? group?.size ?? "md";
  const { invalid, ...props } = options.props;
  const { isRequired } = resolveOptionality(options);
  const selectedLabel = labelOf(props);
  return HeldTypeahead(h, {
    key: options.key,
    props: {
      ...props,
      disabled: props.disabled === true || group?.isDisabled === true,
      limit: props.limit ?? options.maxMenuItems ?? 10,
      required: props.required ?? isRequired,
      autoHighlight: props.autoHighlight ?? true,
      hasEntriesOnFocus: options.hasEntriesOnFocus,
      minQueryLength: options.minQueryLength,
    },
    onEmit: options.onEmit,
    view: (combobox) =>
      TextField(h, {
        id: "typeahead",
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
          const { showToken } = combobox;
          const clear =
            options.hasClear !== false && !isDisabled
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
          return [
            withStyleX(
              withThemeProps(
                combobox.inputGroup(elementOf(h, "div")),
                "typeahead",
                { size, status },
              ),
              [
                wrapperStyles.base,
                wrapperStyles.textField,
                styles.wrapper,
                wrapperSizeStyles[size],
                status !== undefined && statusBorderStyles[status],
                status !== undefined &&
                  !isDisabled &&
                  statusHoverShadowStyles[status],
                isDisabled && wrapperStyles.disabled,
                boxXstyle,
                options.controlXstyle,
              ],
            ).children(
              options.startIcon !== undefined &&
                Icon(h, {
                  icon: options.startIcon,
                  size: "sm",
                  color: "secondary",
                }),
              withStyleX(elementOf(h, "div"), styles.contentLane)
                .key("content")
                .children(
                  showToken &&
                    Token(h, {
                      label: selectedLabel,
                      size,
                      isDisabled,
                      xstyle: styles.tokenOverlay,
                    }).attr("aria-hidden", "true"),
                  withStyleX(combobox.input(control(h.input)).key("input"), [
                    typeaheadInputStyles.input,
                    isDisabled && typeaheadInputStyles.disabled,
                    showToken && styles.inputHidden,
                  ])
                    .attr("type", "text")
                    .attr(
                      "placeholder",
                      showToken ? undefined : props.placeholder,
                    )
                    .attr("autocomplete", "off")
                    .attr("enterkeyhint", "search")
                    .attr("autocorrect", "off")
                    .attr("autofocus", flag(options.hasAutoFocus === true))
                    .attr("data-autofocus", flag(options.hasAutoFocus === true))
                    .attr("aria-label", name)
                    .attr("aria-describedby", describedBy),
                ),
              (clear !== undefined || statusIcon !== false) &&
                withStyleX(elementOf(h, "div"), styles.endLane).children(
                  clear !== undefined &&
                    Button(h, {
                      label: "Clear selection",
                      variant: "ghost",
                      size: "sm",
                      isIconOnly: true,
                      icon: withThemeProps(
                        Icon(h, {
                          icon: "close",
                          color: "secondary",
                          size: "sm",
                        }),
                        "input-clear-icon",
                        {},
                      ),
                      element: withThemeProps(clear, "input-clear-button", {}),
                      xstyle: clearStyles.button,
                    }),
                  statusIcon,
                ),
            ),
            typeaheadPopup(h, combobox, {
              size,
              selected: props.value,
              emptySearchText: options.emptySearchText,
            }),
          ];
        },
      }),
  });
};
