// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Typeahead`: the kit's `Combobox` inside `fieldParts.ts`'s field, with
 * the look of Astryx 0.7.35 `Typeahead/Typeahead.tsx`,
 * `Typeahead/BaseTypeahead.tsx`, `Typeahead/TypeaheadItem.tsx`,
 * `Field/InputClearButton.tsx` and `Popover/usePopover.tsx`.
 *
 * The behavior is the kit's, as `effect/ui/kit/Combobox` documents it. The
 * port holds only whether the list shows and the input's text. The picked
 * value shows as Astryx's token over the input until the input has focus.
 *
 * Left out: async and debounced search; the `menu` slot; selecting the text
 * when editing starts;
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
  sizeVars,
  spacingVars,
  typeScaleVars,
  typographyVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as KitCombobox from "effect/ui/kit/Combobox";
import type * as Input from "effect/ui/kit/Input";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import { clearButton } from "./clearButton.ts";
import {
  attachedStatusIcon,
  type FieldControl,
  type FieldLookProps,
  type FieldStatusType,
  statusBoxStyles,
  TextField,
  wrapperStyles,
} from "./fieldParts.ts";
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
import { layerViewportInset } from "./layerViewportInset.stylex.ts";
import { popoverPositionerStyles, popoverStyles } from "./Popover.ts";
import { surfaceEdgeStyles } from "./surfaceEdge.ts";
import { Token } from "./Token.ts";

export type TypeaheadSize = "sm" | "md" | "lg";
export type TypeaheadStatusType = FieldStatusType;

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
  groupHeading: {
    paddingInline: spacingVars["--spacing-2"],
    paddingBlockStart: spacingVars["--spacing-2"],
    paddingBlockEnd: spacingVars["--spacing-1"],
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    color: colorVars["--color-text-secondary"],
    userSelect: "none",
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
  description: {
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    color: colorVars["--color-text-secondary"],
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
});

// Astryx's selected item's check, `<Icon icon="check" color="primary">`.
const checkStyles = stylex.create({
  primary: { color: colorVars["--color-icon-primary"] },
});

const surfaceStyles = stylex.create({
  positioner: { cursor: "auto" },
  surface: {
    boxSizing: "border-box",
    minWidth: "var(--anchor-width)",
  },
  fixedWidth: (width: string) => ({ width }),
});

const {
  open: _open,
  inputValue: _inputValue,
  ...propsFields
} = KitCombobox.ComboboxProps.fields;

/** The kit's `ComboboxProps` without `open` and `inputValue`, which the field holds. */
export const TypeaheadProps = Schema.Struct(propsFields);
export type TypeaheadProps = typeof TypeaheadProps.Type;

/** What the field emits: the kit's `Picked` and `RequestedInputValue`. */
export const TypeaheadEvents = UiSchema.TaggedEnum({
  Picked: {
    value: KitCombobox.ComboboxValue,
    reason: KitCombobox.ComboboxChangeReason,
  },
  RequestedInputValue: {
    inputValue: Schema.String,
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
});

const labelOf = (props: TypeaheadProps): string => {
  const { value } = props;
  return typeof value === "string"
    ? (props.items.find((item) => item.value === value)?.label ?? "")
    : "";
};

const HeldTypeahead = Html.component({
  name: "AstryxTypeahead",
  props: Schema.Struct({
    ...propsFields,
    openingQuery: Schema.optional(Schema.String),
  }),
  model: Schema.Struct({ open: Schema.Boolean, inputValue: Schema.String }),
  message: TypeaheadMessage,
  events: TypeaheadEvents,
  restore: false,
}).make({
  init: ({ props: { openingQuery, ...props } }) =>
    openingQuery === undefined
      ? { open: false, inputValue: labelOf(props) }
      : { open: true, inputValue: openingQuery },
  update: {
    RequestedOpenTypeahead: ($) => $.evolve({ open: true }),
    RequestedCloseTypeahead: ($) => $.evolve({ open: false }),
    PickedTypeahead: ($, { value, reason }) =>
      $.emit(TypeaheadEvents.Picked({ value, reason })),
    RequestedInputValueTypeahead: ($, { inputValue, reason }) =>
      $.evolve({ inputValue }).emit(
        TypeaheadEvents.RequestedInputValue({ inputValue, reason }),
      ),
  },
  parts: (p, model) => {
    const { openingQuery: _openingQuery, ...props } = p.props;
    return p.child(KitCombobox.Combobox, {
      props: { ...props, open: model.open, inputValue: model.inputValue },
      onEmit: {
        RequestedOpen: () => TypeaheadMessage.RequestedOpenTypeahead(),
        RequestedClose: () => TypeaheadMessage.RequestedCloseTypeahead(),
        Picked: ({ value, reason }) =>
          TypeaheadMessage.PickedTypeahead({ value, reason }),
        RequestedInputValue: ({ inputValue, reason }) =>
          TypeaheadMessage.RequestedInputValueTypeahead({ inputValue, reason }),
        Highlighted: () => undefined,
        Settled: () => undefined,
      },
      parts: (combobox) => combobox,
    });
  },
});

type EventOf<Tag extends (typeof TypeaheadEvents.Type)["_tag"]> = Extract<
  typeof TypeaheadEvents.Type,
  { readonly _tag: Tag }
>;

/** The props that draw the field, with Astryx's names and values. */
export interface TypeaheadLookProps<M> extends FieldLookProps {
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
  /** Draws an item in the list in place of its label. */
  readonly renderItem?:
    | ((item: KitCombobox.ComboboxItem) => View.Input<M>)
    | undefined;
  /** The text the field first shows, with its matches, in place of the value's. */
  readonly openingQuery?: string | undefined;
}

export interface TypeaheadOptions<M> extends TypeaheadLookProps<M> {
  /** Names the instance under its parent; two fields there each need one. */
  readonly key?: string | undefined;
  /**
   * The kit's props, `open` and `inputValue` aside, and `Field`'s `invalid`.
   * `limit` is 10 and `autoHighlight` true by default.
   */
  readonly props: TypeaheadProps & { readonly invalid?: boolean | undefined };
  /** The kit's `Picked`, and its `RequestedInputValue` as the text changes. */
  readonly onEmit?:
    | ((event: typeof TypeaheadEvents.Type) => M | undefined)
    | {
        readonly Picked: (event: EventOf<"Picked">) => M | undefined;
        readonly RequestedInputValue?:
          | ((event: EventOf<"RequestedInputValue">) => M | undefined)
          | undefined;
      }
    | undefined;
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
  debounceMs: {
    rule: "out-of-scope",
    reason:
      "The delay before an async search; the kit filters `items` as the text changes.",
  },
  onChangeQuery: {
    rule: "kit-owns-it",
    reason: "The kit's `RequestedInputValue`.",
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

/** Astryx's `TypeaheadItem`: a label, with an icon before and a text below. */
export const typeaheadItem = <M>(
  h: Html.H<M>,
  item: {
    readonly label: string;
    readonly icon?: View.Input<M>;
    readonly description?: string | undefined;
  },
) =>
  withStyleX(
    withThemeProps(elementOf(h, "div"), "typeahead-item", {}),
    itemStyles.container,
  ).children(
    item.icon,
    withStyleX(elementOf(h, "div"), itemStyles.content).children(
      withStyleX(elementOf(h, "span"), itemStyles.label).children(item.label),
      item.description !== undefined &&
        withStyleX(elementOf(h, "span"), itemStyles.description).children(
          item.description,
        ),
    ),
  );

/**
 * Astryx's `BaseTypeahead` popup, which `Tokenizer` draws too: the matches
 * under the field and their group headings, a check on each selected one, and
 * the empty text.
 */
export const typeaheadPopup = <M>(
  h: Html.H<M>,
  combobox: Pick<
    ComboboxParts<M>,
    | "positioner"
    | "popup"
    | "list"
    | "items"
    | "groups"
    | "group"
    | "groupLabel"
    | "selectedItems"
    | "highlighted"
    | "item"
    | "empty"
  >,
  options: Pick<TypeaheadLookProps<M>, "emptySearchText" | "renderItem"> & {
    readonly size: TypeaheadSize;
    /** Pixels; the list is never narrower than the field. */
    readonly menuWidth?: number | undefined;
  },
) => {
  const { size, menuWidth } = options;
  const selected = new Set(combobox.selectedItems.map(({ value }) => value));
  const row = (item: KitCombobox.ComboboxItem) => {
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
      withStyleX(elementOf(h, "span"), baseStyles.itemContent).children(
        options.renderItem === undefined
          ? typeaheadItem(h, { label: item.label })
          : options.renderItem(item),
      ),
      isSelected &&
        Icon(h, {
          icon: "check",
          xstyle: checkStyles.primary,
          size: "sm",
        }),
    );
  };
  return combobox
    .positioner(
      withStyleX(elementOf(h, "div").key("popup"), [
        layerTextReset.reset,
        popoverPositionerStyles.base,
        surfaceStyles.positioner,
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
          popoverStyles.surface,
          surfaceStyles.surface,
          menuWidth !== undefined &&
            surfaceStyles.fixedWidth(
              `min(${String(menuWidth)}px, ${layerViewportInset.maxInlineSizeFallback})`,
            ),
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
            combobox.groups.flatMap(({ key, items }) =>
              key === undefined
                ? items.map(row)
                : combobox
                    .group({
                      element: elementOf(h, "div").key(`group-${key}`),
                      group: key,
                    })
                    .children(
                      withStyleX(
                        combobox.groupLabel({
                          element: elementOf(h, "div"),
                          group: key,
                        }),
                        baseStyles.groupHeading,
                      ).children(key),
                      items.map(row),
                    ),
            ),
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
 * Astryx's `Typeahead` box, which `Autocomplete` draws too: the start icon,
 * the input, the clear button and the status icon, with the popup below.
 */
export const typeaheadBox = <M>(
  h: Html.H<M>,
  combobox: Parameters<typeof typeaheadPopup<M>>[1] &
    Pick<ComboboxParts<M>, "inputGroup" | "input" | "clear" | "readOnly">,
  field: FieldControl,
  options: Pick<
    TypeaheadLookProps<M>,
    | "startIcon"
    | "hasClear"
    | "emptySearchText"
    | "renderItem"
    | "hasAutoFocus"
    | "controlXstyle"
  > & {
    /** The class the theme targets, after `astryx-`. */
    readonly theme: string;
    readonly size: TypeaheadSize;
    readonly element: Input.InputElement<M>;
    readonly placeholder: string | undefined;
    readonly clearLabel: string;
    /** The picked value, drawn as a token over the input until it has focus. */
    readonly tokenLabel?: string | undefined;
  },
) => {
  const { size, tokenLabel = "" } = options;
  const { status, isDisabled } = field;
  const clear =
    options.hasClear !== false && !isDisabled && !combobox.readOnly
      ? combobox.clear({ element: elementOf(h, "button") })
      : undefined;
  const statusIcon = attachedStatusIcon(h, status, field.isAttached);
  return withStyleX(
    withThemeProps(combobox.inputGroup(elementOf(h, "div")), options.theme, {
      size,
      status,
    }),
    [
      wrapperStyles.base,
      wrapperStyles.textField,
      styles.wrapper,
      wrapperSizeStyles[size],
      statusBoxStyles(status, isDisabled),
      isDisabled && wrapperStyles.disabled,
      field.boxXstyle,
      options.controlXstyle,
    ],
  ).children(
    options.startIcon !== undefined &&
      Icon(h, { icon: options.startIcon, size: "sm", color: "secondary" }),
    withStyleX(elementOf(h, "div"), styles.contentLane).children(
      withStyleX(combobox.input(field.control(options.element)), [
        typeaheadInputStyles.input,
        isDisabled && typeaheadInputStyles.disabled,
        tokenLabel !== "" && styles.inputUnderToken,
      ])
        .attr("placeholder", options.placeholder)
        .attr("autofocus", options.hasAutoFocus === true ? "" : undefined)
        .attr("aria-label", field.name)
        .attr("aria-describedby", field.describedBy),
      // After the input: drawn before it, a token that comes or
      // goes makes the renderer rebuild the kit's input wrapper.
      tokenLabel !== "" &&
        Token(h, {
          label: tokenLabel,
          size,
          isDisabled,
          xstyle: styles.tokenOverlay,
        }).attr("aria-hidden", "true"),
    ),
    (clear !== undefined || statusIcon !== false) &&
      withStyleX(elementOf(h, "div"), styles.endLane).children(
        clear !== undefined && clearButton(h, options.clearLabel, clear),
        statusIcon,
      ),
    typeaheadPopup(h, combobox, {
      size,
      emptySearchText: options.emptySearchText,
      renderItem: options.renderItem,
    }),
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
  const { onEmit } = options;
  return TextField(h, {
    id: "typeahead",
    key: options.key,
    look: options,
    props: options.props,
    error: options.error,
    inputGroup: group,
    control: (field) =>
      HeldTypeahead(h, {
        key: options.key,
        props: {
          align: "start",
          sideOffset: 4,
          collisionPadding: LAYER_GUTTER,
          limit: 10,
          autoHighlight: true,
          ...props,
          disabled: field.isDisabled,
          required: props.required ?? field.isRequired,
          openingQuery: options.openingQuery,
        },
        onEmit:
          onEmit === undefined || typeof onEmit === "function"
            ? onEmit
            : {
                Picked: onEmit.Picked,
                RequestedInputValue:
                  onEmit.RequestedInputValue ?? (() => undefined),
              },
        view: (combobox) =>
          typeaheadBox(h, combobox, field, {
            ...options,
            theme: "typeahead",
            size,
            element: h.input.attr("enterkeyhint", "search"),
            placeholder: props.placeholder,
            clearLabel: "Clear selection",
            tokenLabel: labelOf(props),
          }),
      }),
  });
};
