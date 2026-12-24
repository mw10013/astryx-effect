// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Typeahead`: the kit's `Combobox` inside `field.ts`'s field, with
 * the look of Astryx 0.7.35 `Typeahead/Typeahead.tsx`,
 * `Typeahead/BaseTypeahead.tsx`, `Typeahead/TypeaheadItem.tsx`,
 * `Field/InputClearButton.tsx` and `Popover/usePopover.tsx`.
 *
 * The behavior is the kit's, as `effect/ui/kit/Combobox` documents it. The
 * port holds only whether the list shows and the input's text. The picked
 * value shows as Astryx's token over the input until the input has focus.
 *
 * Left out: async and debounced search; item icons, descriptions and group
 * headings; the `menu` slot; selecting the text when editing starts;
 * `disabledMessage` and `labelTooltip`; `statusVariant: 'tooltip'`, which
 * hides the status message behind hover and focus; use `attached` or
 * `detached` (#146).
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
import * as Html from "effect/ui/html/Html";
import * as KitCombobox from "effect/ui/kit/Combobox";
import * as UiSchema from "effect/ui/UiSchema";

import { Button } from "./Button.ts";
import {
  type FieldLookProps,
  type FieldLookStatusType,
  type FieldStatusType,
  type FieldStatusVariant,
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
import { surfaceEdgeStyles } from "./surfaceEdge.ts";
import { Token } from "./Token.ts";

export type TypeaheadSize = "sm" | "md" | "lg";
export type TypeaheadStatusType = FieldStatusType;
export type TypeaheadLookStatusType = FieldLookStatusType;
export type TypeaheadStatusVariant = FieldStatusVariant;

const COARSE = "@media (pointer: coarse)";
const IOS = "@supports (-webkit-touch-callout: none)";

// Copied from Astryx 0.7.35 `Typeahead/Typeahead.tsx`.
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
  inputUnderToken: {
    opacity: { default: 0, ":focus": 1 },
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
    // The kit wraps the input in a span when it has a form input.
    visibility: {
      default: null,
      ":is(:focus ~ *, :has(> :focus) ~ *)": "hidden",
    },
  },
});

// Copied from Astryx 0.7.35 `Typeahead/Typeahead.tsx`.
const wrapperSizeStyles = stylex.create({
  sm: { minHeight: sizeVars["--size-element-sm"] },
  md: { minHeight: sizeVars["--size-element-md"] },
  lg: { minHeight: sizeVars["--size-element-lg"] },
});

// Copied from Astryx 0.7.35 `Typeahead/BaseTypeahead.tsx`: the input, which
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

// Copied from Astryx 0.7.35 `Typeahead/BaseTypeahead.tsx`.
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

// Copied from Astryx 0.7.35 `Typeahead/BaseTypeahead.tsx`.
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

// Copied from Astryx 0.7.35 `Typeahead/TypeaheadItem.tsx`, with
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

// Copied from Astryx 0.7.35 `Field/InputClearButton.tsx`, without its
// pointer-only hit area.
const clearStyles = stylex.create({
  button: {
    height: "20px",
    flexShrink: 0,
  },
  glyphPointer: {
    display: "contents",
    pointerEvents: "auto",
  },
});

// Copied from Astryx 0.7.35 `Popover/usePopover.tsx`: the popover's surface.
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
    cursor: "auto",
  },
});

const {
  open: _open,
  inputValue: _inputValue,
  ...propsFields
} = KitCombobox.ComboboxProps.fields;

/** The kit's `ComboboxProps` without `open` and `inputValue`, which the field holds. */
export const TypeaheadProps = Schema.Struct(propsFields);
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
  RequestedInputValueTypeahead: { inputValue: Schema.String },
});

const labelOf = (props: TypeaheadProps): string => {
  const { value } = props;
  return typeof value === "string"
    ? (props.items.find((item) => item.value === value)?.label ?? "")
    : "";
};

const HeldTypeahead = Html.component({
  name: "AstryxTypeahead",
  props: TypeaheadProps,
  model: Schema.Struct({ open: Schema.Boolean, inputValue: Schema.String }),
  message: TypeaheadMessage,
  events: TypeaheadEvents,
  restore: false,
}).make({
  init: ({ props }) => ({ open: false, inputValue: labelOf(props) }),
  update: {
    RequestedOpenTypeahead: ($) => $.evolve({ open: true }),
    RequestedCloseTypeahead: ($) => $.evolve({ open: false }),
    PickedTypeahead: ($, { value, reason }) =>
      $.emit(TypeaheadEvents.Picked({ value, reason })),
    RequestedInputValueTypeahead: ($, { inputValue }) =>
      $.evolve({ inputValue }),
  },
  parts: (p, model) =>
    p.child(KitCombobox.Combobox, {
      props: { ...p.props, open: model.open, inputValue: model.inputValue },
      onEmit: {
        RequestedOpen: () => TypeaheadMessage.RequestedOpenTypeahead(),
        RequestedClose: () => TypeaheadMessage.RequestedCloseTypeahead(),
        Picked: ({ value, reason }) =>
          TypeaheadMessage.PickedTypeahead({ value, reason }),
        RequestedInputValue: ({ inputValue }) =>
          TypeaheadMessage.RequestedInputValueTypeahead({ inputValue }),
        Highlighted: () => undefined,
        Settled: () => undefined,
      },
      parts: (combobox) => combobox,
    }),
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
  /** Focuses the input once it is drawn. */
  readonly hasAutoFocus?: boolean | undefined;
}

export interface TypeaheadOptions<M> extends TypeaheadLookProps {
  /** Names the instance under its parent; two fields there each need one. */
  readonly key?: string | undefined;
  /**
   * The kit's props, `open` and `inputValue` aside, and `Field`'s `invalid`.
   * `limit` is 10 and `autoHighlight` true by default.
   */
  readonly props: TypeaheadProps & { readonly invalid?: boolean | undefined };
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
  hasEntriesOnFocus: {
    rule: "kit-owns-it",
    reason:
      "The kit opens the list on a press, an arrow key or typing; `props.openOnInputClick` turns the press off.",
  },
  minQueryLength: {
    rule: "kit-owns-it",
    reason: "The kit opens the list at any length of text.",
  },
  maxMenuItems: { rule: "kit-owns-it", reason: "The kit's `props.limit`." },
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
 * under the field, a check on each selected one, and the empty text.
 */
export const typeaheadPopup = <M>(
  h: Html.H<M>,
  combobox: Pick<
    ComboboxParts<M>,
    | "positioner"
    | "popup"
    | "list"
    | "items"
    | "selectedItems"
    | "highlighted"
    | "item"
    | "empty"
  >,
  options: {
    readonly size: TypeaheadSize;
    readonly emptySearchText: string | undefined;
  },
) => {
  const { size } = options;
  const selected = new Set(combobox.selectedItems.map(({ value }) => value));
  return combobox
    .positioner(
      withStyleX(elementOf(h, "div").key("popup"), [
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
              const isSelected = selected.has(item.value);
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

/**
 * A labelled search field with Astryx's look: the label, the description
 * when there is one, the bordered box with the input, the selected value's
 * token and the clear button, the message box, and the popup of matches.
 * A view that draws several gives each a `key`.
 */
export const Typeahead = <M>(h: Html.H<M>, options: TypeaheadOptions<M>) => {
  const group = options.inputGroup;
  const size = options.size ?? group?.size ?? "md";
  const { invalid: _invalid, ...props } = options.props;
  const selectedLabel = labelOf(props);
  return TextField(h, {
    id: "typeahead",
    key: options.key,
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
      HeldTypeahead(h, {
        key: options.key,
        props: {
          align: "start",
          sideOffset: 4,
          collisionPadding: LAYER_GUTTER,
          limit: 10,
          autoHighlight: true,
          ...props,
          disabled: isDisabled,
          required: props.required ?? isRequired,
        },
        onEmit: options.onEmit,
        view: (combobox) => {
          const clear =
            options.hasClear !== false && !isDisabled && !combobox.readOnly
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
          return withStyleX(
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
            withStyleX(elementOf(h, "div"), styles.contentLane).children(
              withStyleX(combobox.input(control(h.input)), [
                typeaheadInputStyles.input,
                isDisabled && typeaheadInputStyles.disabled,
                selectedLabel !== "" && styles.inputUnderToken,
              ])
                .attr("placeholder", props.placeholder)
                .attr("enterkeyhint", "search")
                .attr(
                  "autofocus",
                  options.hasAutoFocus === true ? "" : undefined,
                )
                .attr("aria-label", name)
                .attr("aria-describedby", describedBy),
              // After the input: drawn before it, a token that comes or
              // goes makes the renderer rebuild the kit's input wrapper.
              selectedLabel !== "" &&
                Token(h, {
                  label: selectedLabel,
                  size,
                  isDisabled,
                  xstyle: styles.tokenOverlay,
                }).attr("aria-hidden", "true"),
            ),
            (clear !== undefined || statusIcon !== false) &&
              withStyleX(elementOf(h, "div"), styles.endLane).children(
                clear !== undefined &&
                  Button(h, {
                    label: "Clear selection",
                    variant: "ghost",
                    size: "sm",
                    isIconOnly: true,
                    icon: withStyleX(
                      elementOf(h, "span"),
                      clearStyles.glyphPointer,
                    ).children(
                      withThemeProps(
                        Icon(h, {
                          icon: "close",
                          color: "secondary",
                          size: "sm",
                        }),
                        "input-clear-icon",
                        {},
                      ),
                    ),
                    element: withThemeProps(clear, "input-clear-button", {}),
                    xstyle: clearStyles.button,
                  }),
                statusIcon,
              ),
            typeaheadPopup(h, combobox, {
              size,
              emptySearchText: options.emptySearchText,
            }),
          );
        },
      }),
  });
};
