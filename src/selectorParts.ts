// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * What `Selector` and `MultiSelector` share: the kit's `Select`, or with
 * `hasSearch` the kit's `Combobox` with `inputInPopup`, held open by the
 * port, and the looks of Astryx 0.7.35's box variants, search row and list
 * (`Selector/Selector.tsx`, `MultiSelector/MultiSelector.tsx`,
 * `Field/PanelSearchInput.tsx`).
 */

import {
  colorVars,
  durationVars,
  easeVars,
  focusVars,
  fontWeightVars,
  radiusVars,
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
import * as KitSelect from "effect/ui/kit/Select";
import * as UiSchema from "effect/ui/UiSchema";
import * as View from "effect/ui/View";

import { clearButton } from "./clearButton.ts";
import { Divider } from "./Divider.ts";
import type { FieldStatusType } from "./fieldParts.ts";
import { Icon } from "./Icon.ts";
import { elementOf, withStyleX, withThemeProps } from "./internal.ts";
import { layerViewportInset } from "./layerViewportInset.stylex.ts";
import { LOCALE } from "./locale.ts";
import {
  PresentationKey,
  presentationOpenChanged,
} from "./popupPresentation.ts";
import { reducedMotionTransform } from "./reducedMotion.stylex";
import { visuallyHiddenStyles } from "./VisuallyHidden.ts";

const COARSE = "@media (pointer: coarse)";
const FORCED_COLORS = "@media (forced-colors: active)";
const IOS = "@supports (-webkit-touch-callout: none)";

export const selectorBoxStyles = stylex.create({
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
    transitionProperty: "background-image, background-color, color, opacity",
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
    transitionProperty: "background-image, background-color, color, opacity",
  },
  noOverlay: {
    backgroundImage: "none",
  },
  readOnly: {
    cursor: "default",
  },
});

export const selectorListStyles = stylex.create({
  searchPanel: {
    display: "flex",
    flexDirection: "column",
    maxHeight: "var(--available-height)",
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
  emptyState: {
    padding: spacingVars["--spacing-3"],
    textAlign: "center",
    color: colorVars["--color-text-secondary"],
    fontFamily: typographyVars["--font-family-body"],
    fontSize: typeScaleVars["--text-label-size"],
    lineHeight: typeScaleVars["--text-label-leading"],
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
});

// Copied from Astryx 0.7.35 `Field/PanelSearchInput.tsx`.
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

// Astryx rings an option that a key highlighted. The kit's select focuses it,
// which `itemFocusVisible` sees; its combobox leaves focus in the search.
const ringStyles = stylex.create({
  item: {
    outlineWidth: focusVars["--focus-outline-width"],
    outlineStyle: focusVars["--focus-outline-style"],
    outlineColor: focusVars["--focus-outline-color"],
    outlineOffset: `calc(-1 * ${focusVars["--focus-outline-width"]})`,
  },
});

export const selectorSurfaceStyles = stylex.create({
  surface: {
    boxSizing: "border-box",
    minWidth: stylex.firstThatWorks(
      `min(var(--anchor-width), ${layerViewportInset.maxInlineSize})`,
      `min(var(--anchor-width), ${layerViewportInset.maxInlineSizeFallback})`,
    ),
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

// The bordered box's `:focus-within` look, from `fieldParts.ts`'s
// `wrapperStyles`, while the list is open. Astryx keeps focus on its trigger
// while its list is open; the kit's select moves it into the popover, whose
// focus the box's `:focus-within` does not see.
export const selectorOpenStyles = stylex.create({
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

interface OptionData {
  readonly value: string;
  readonly label?: string | undefined;
  readonly disabled?: boolean | undefined;
  readonly action?: { readonly label: string } | undefined;
}

/** A plain value, an option, a divider, or a section under an optional title. */
export type SelectorListed<O extends OptionData> =
  | string
  | O
  | { readonly type: "divider" }
  | {
      readonly type: "section";
      readonly title?: string | undefined;
      readonly options: readonly O[];
    };

/** An option with its label filled in. */
export type SelectorListedItem<O extends OptionData> = O & {
  readonly label: string;
};

const dataOf = <O extends OptionData>(
  entry: SelectorListed<O>,
): readonly (O | OptionData)[] =>
  typeof entry === "string"
    ? [{ value: entry }]
    : "value" in entry
      ? [entry]
      : entry.type === "section"
        ? entry.options
        : [];

export const optionsOf = <O extends OptionData>(
  listed: readonly SelectorListed<O>[],
): readonly SelectorListedItem<O>[] =>
  listed.flatMap((entry) =>
    dataOf(entry).map(
      (option) =>
        ({
          ...option,
          label: option.label ?? option.value,
        }) as SelectorListedItem<O>,
    ),
  );

export const kitItemsOf = <O extends OptionData>(
  listed: readonly SelectorListed<O>[],
): readonly KitCombobox.ComboboxItem[] =>
  listed.flatMap((entry, index) =>
    dataOf(entry).map(({ value, label, disabled }) => ({
      value,
      label: label ?? value,
      disabled,
      group: String(index),
    })),
  );

// The kit's grid holds only items, so an action is one, known by its value.
const ACTION = "astryx-action:";

export const actionItemValue = (value: string) => `${ACTION}${value}`;
const isAction = ({ value }: KitCombobox.ComboboxItem) =>
  value.startsWith(ACTION);

export const actionedValues = <O extends OptionData>(
  listed: readonly SelectorListed<O>[],
): readonly string[] =>
  listed.flatMap((entry) =>
    dataOf(entry).flatMap(({ value, action }) =>
      action === undefined ? [] : [value],
    ),
  );

/**
 * Each option in a row of its own, with its action beside it. The action has
 * the option's label, so a search keeps or drops both.
 */
const inRows = (
  items: readonly KitCombobox.ComboboxItem[],
  actioned: readonly string[],
): readonly KitCombobox.ComboboxItem[] => {
  const values = new Set(actioned);
  return items.flatMap((item, row) => [
    { ...item, row },
    ...(values.has(item.value)
      ? [
          {
            value: actionItemValue(item.value),
            label: item.label,
            group: item.group,
            row,
          },
        ]
      : []),
  ]);
};

const {
  open: _open,
  items: _items,
  multiple: _multiple,
  placeholder: _placeholder,
  alignItemWithTrigger: _alignItemWithTrigger,
  ...sharedFields
} = KitSelect.SelectProps.fields;

export const selectorPropsFields = {
  ...sharedFields,
  autoHighlight: KitCombobox.ComboboxProps.fields.autoHighlight,
  filter: KitCombobox.ComboboxProps.fields.filter,
};

const ChangeReason = Schema.Union([
  KitCombobox.ComboboxChangeReason,
  KitSelect.SelectChangeReason,
]);

const sharedEvents = {
  Picked: { value: KitCombobox.ComboboxValue, reason: ChangeReason },
  RequestedInputValue: {
    inputValue: Schema.String,
    reason: KitCombobox.ComboboxChangeReason,
  },
  ChangedOpen: { open: Schema.Boolean },
};

/**
 * What a selector emits: the kit's `Picked`, with a search row its
 * `RequestedInputValue`, and `ChangedOpen` as the list opens and closes.
 */
export const SelectorEvents = UiSchema.TaggedEnum(sharedEvents);
export type SelectorEvent = typeof SelectorEvents.Type;

export const MultiSelectorEvents = UiSchema.TaggedEnum({
  ...sharedEvents,
  /** The control beside the option with this `value`. */
  PressedAction: { value: Schema.String },
});
export type MultiSelectorEvent = typeof MultiSelectorEvents.Type;

type Handlers<Event extends { readonly _tag: string }, M> = {
  readonly [Tag in Exclude<Event["_tag"], "Picked">]?:
    | ((event: Extract<Event, { readonly _tag: Tag }>) => M | undefined)
    | undefined;
} & {
  readonly Picked: (
    event: Extract<Event, { readonly _tag: "Picked" }>,
  ) => M | undefined;
};

/** A selector's `onEmit`: a callback, or a handler for each event it wants. */
export type SelectorOnEmit<
  M,
  Event extends SelectorEvent | MultiSelectorEvent = SelectorEvent,
> = ((event: Event) => M | undefined) | Handlers<Event, M>;

export const everyEvent = <M>(
  onEmit: SelectorOnEmit<M, MultiSelectorEvent> | undefined,
) =>
  onEmit === undefined || typeof onEmit === "function"
    ? onEmit
    : {
        Picked: onEmit.Picked,
        RequestedInputValue: onEmit.RequestedInputValue ?? (() => undefined),
        ChangedOpen: onEmit.ChangedOpen ?? (() => undefined),
        PressedAction: onEmit.PressedAction ?? (() => undefined),
      };

const SelectorMessage = UiSchema.TaggedEnum({
  RequestedOpenSelector: {},
  RequestedCloseSelector: {},
  PickedSelector: { value: KitCombobox.ComboboxValue, reason: ChangeReason },
  RequestedInputValueSelector: {
    inputValue: Schema.String,
    reason: KitCombobox.ComboboxChangeReason,
  },
  HighlightedSelector: { reason: KitCombobox.ComboboxHighlightReason },
  PressedClearSelector: {},
  PressedClearSearchSelector: {},
});

const Trigger = Html.ref("AstryxSelector.trigger", "button");
const SearchInput = Html.ref("AstryxSelector.search", "input");

export const makeHeldSelector = (name: string, multiple: boolean) =>
  Html.component({
    name,
    props: Schema.Struct({
      ...selectorPropsFields,
      items: Schema.Array(KitCombobox.ComboboxItem),
      placeholder: KitSelect.SelectProps.fields.placeholder,
      alignItemWithTrigger: KitSelect.SelectProps.fields.alignItemWithTrigger,
      hasSearch: Schema.Boolean,
      inline: Schema.optional(Schema.Boolean),
      tracksPresentation: Schema.optional(Schema.Boolean),
      hasClear: Schema.Boolean,
      isDefaultOpen: Schema.Boolean,
      /** The options with an action; any at all makes the list a grid. */
      actioned: Schema.optional(Schema.Array(Schema.String)),
    }),
    model: Schema.Struct({
      open: Schema.Boolean,
      inputValue: Schema.String,
      isSearchKeyHighlight: Schema.Boolean,
    }),
    message: SelectorMessage,
    reads: { presentation: { provider: PresentationKey, optional: true } },
    events: MultiSelectorEvents,
    restore: false,
  }).make({
    init: ({ props: { isDefaultOpen, disabled, readOnly } }) => ({
      open: isDefaultOpen && disabled !== true && readOnly !== true,
      inputValue: "",
      isSearchKeyHighlight: false,
    }),
    update: {
      RequestedOpenSelector: ($) => {
        if ($.model.open) return $.model;
        const step = $.evolve({ open: true }).emit(
          MultiSelectorEvents.ChangedOpen({ open: true }),
        );
        return $.props.tracksPresentation
          ? step.send(PresentationKey, presentationOpenChanged(true))
          : step;
      },
      RequestedCloseSelector: ($) => {
        if (!$.model.open) return $.model;
        const step = $.evolve({ open: false }).emit(
          MultiSelectorEvents.ChangedOpen({ open: false }),
        );
        return $.props.tracksPresentation
          ? step.send(PresentationKey, presentationOpenChanged(false))
          : step;
      },
      PickedSelector: ($, { value, reason }) => {
        const pressed = $.props.actioned?.find((actioned) =>
          [value ?? []].flat().includes(actionItemValue(actioned)),
        );
        return $.emit(
          pressed === undefined
            ? MultiSelectorEvents.Picked({ value, reason })
            : MultiSelectorEvents.PressedAction({ value: pressed }),
        );
      },
      RequestedInputValueSelector: ($, { inputValue, reason }) =>
        $.evolve({ inputValue }).emit(
          MultiSelectorEvents.RequestedInputValue({ inputValue, reason }),
        ),
      HighlightedSelector: ($, { reason }) =>
        $.evolve({ isSearchKeyHighlight: reason === "keyboard" }),
      PressedClearSelector: ($) =>
        $.emit(
          MultiSelectorEvents.Picked({
            value: multiple ? [] : null,
            reason: "none",
          }),
        ).run(HtmlCommand.Focus.make({ ref: Trigger }).pipe(Command.asNoop)),
      PressedClearSearchSelector: ($) =>
        $.evolve({ inputValue: "" })
          .emit(
            MultiSelectorEvents.RequestedInputValue({
              inputValue: "",
              reason: "input-clear",
            }),
          )
          .run(
            HtmlCommand.Focus.make({ ref: SearchInput }).pipe(Command.asNoop),
          ),
    },
    parts: (p, model) => {
      const {
        hasSearch,
        inline,
        tracksPresentation: _tracksPresentation,
        hasClear,
        isDefaultOpen: _isDefaultOpen,
        alignItemWithTrigger,
        autoHighlight,
        filter,
        actioned = [],
        ...props
      } = p.props;
      const isGrid = actioned.length > 0;
      const box = p.id("box");
      const canClear =
        hasClear &&
        props.disabled !== true &&
        props.readOnly !== true &&
        [props.value ?? []].flat().length > 0;
      const clearsByKey = canClear && !multiple && !hasSearch && !model.open;
      const shared = {
        ...props,
        ...(multiple && { anchor: box }),
        open: model.open,
        multiple,
      };
      const onEmit = {
        RequestedOpen: () => SelectorMessage.RequestedOpenSelector(),
        RequestedClose: () => SelectorMessage.RequestedCloseSelector(),
        Picked: ({
          value,
          reason,
        }: Parameters<typeof SelectorMessage.PickedSelector>[0]) =>
          inline === true && reason === "escape-key"
            ? undefined
            : SelectorMessage.PickedSelector({ value, reason }),
        Settled: () => undefined,
      };
      const own = {
        box,
        query: model.inputValue,
        isSearchKeyHighlight: hasSearch && model.isSearchKeyHighlight,
        clear: canClear
          ? p.part("button", (b) =>
              b
                .attr("type", "button")
                .on("click", SelectorMessage.PressedClearSelector()),
            )
          : undefined,
      };
      return hasSearch
        ? p.child(KitCombobox.Combobox, {
            props: {
              ...shared,
              items: isGrid ? inRows(props.items, actioned) : props.items,
              grid: isGrid,
              inputValue: model.inputValue,
              inline,
              inputInPopup: inline !== true,
              autoHighlight,
              filter,
              locale: LOCALE,
            },
            onEmit: {
              ...onEmit,
              RequestedInputValue: ({ inputValue, reason }) =>
                inline === true && reason === "escape-key"
                  ? undefined
                  : SelectorMessage.RequestedInputValueSelector({
                      inputValue,
                      reason,
                    }),
              Highlighted: ({ reason }) =>
                SelectorMessage.HighlightedSelector({ reason }),
            },
            parts: (combobox) => ({
              ...combobox,
              ...own,
              isGrid,
              items: combobox.items.filter((item) => !isAction(item)),
              actions: new Map(
                combobox.items
                  .filter(isAction)
                  .map((action) => [action.value, action]),
              ),
              clear:
                multiple && canClear
                  ? View.wrapPart(
                      combobox.clear,
                      <B extends View.PartTarget<"button">>(element: B) =>
                        combobox.clear({ element }),
                    )
                  : own.clear,
              trigger: p.part(combobox.trigger, (b) => b.ref(Trigger)),
              input: p.part(combobox.input, (b) => b.ref(SearchInput)),
              itemText: p.part("div", (b) => b),
              clearSearch:
                model.inputValue === ""
                  ? undefined
                  : p.part("button", (b) =>
                      b
                        .on("mousedown", () => undefined, {
                          preventDefault: "always",
                        })
                        .on(
                          "click",
                          SelectorMessage.PressedClearSearchSelector(),
                        ),
                    ),
            }),
          })
        : p.child(KitSelect.Select, {
            props: { ...shared, alignItemWithTrigger },
            onEmit,
            parts: (select) => ({
              ...select,
              ...own,
              items: p.props.items,
              isGrid: false,
              actions: new Map<string, KitCombobox.ComboboxItem>(),
              row: undefined,
              input: undefined,
              trigger: p.part(select.trigger, (b) =>
                b
                  .ref(Trigger)
                  .on(
                    "keydown",
                    ({ key }) =>
                      clearsByKey && (key === "Delete" || key === "Backspace")
                        ? SelectorMessage.PressedClearSelector()
                        : undefined,
                    { preventDefault: true },
                  ),
              ),
              clearSearch: undefined,
              empty: undefined,
              status: undefined,
            }),
          });
    },
  });

type HeldSelector = ReturnType<typeof makeHeldSelector>;

export type HeldSelectorParts = Parameters<
  NonNullable<Parameters<HeldSelector>[1]["view"]>
>[0];

export const selectorHighlight = (parts: HeldSelectorParts, value: string) => {
  const isHighlighted = parts.highlighted === value;
  return [
    isHighlighted && selectorListStyles.itemHighlighted,
    selectorListStyles.itemFocusVisible,
    isHighlighted && parts.isSearchKeyHighlight && ringStyles.item,
  ];
};

export const selectorIndicator = <M>(
  h: Html.H<M>,
  options: {
    readonly name: string;
    readonly status: FieldStatusType | undefined;
    readonly isReadOnly: boolean;
    readonly isOpen: boolean;
  },
) => {
  const { name, status, isReadOnly, isOpen } = options;
  if (status !== undefined) {
    return withThemeProps(
      Icon(h, {
        icon: status,
        size: "sm",
        color: status,
        xstyle: selectorBoxStyles.icon,
      }),
      "input-status-icon",
      { size: "sm", status },
    );
  }
  if (isReadOnly) return null;
  return withThemeProps(
    Icon(h, {
      icon: "chevronDown",
      color: "secondary",
      size: "sm",
      xstyle: [
        selectorBoxStyles.icon,
        selectorBoxStyles.iconRotation,
        isOpen && selectorBoxStyles.iconOpen,
      ],
    }),
    `${name}-indicator-icon`,
    { state: isOpen ? "expanded" : "collapsed" },
  );
};

const COUNT = new Intl.NumberFormat(LOCALE);

export const selectorSearchPanel = <M>(
  h: Html.H<M>,
  parts: HeldSelectorParts,
  options: {
    readonly name: string;
    readonly placeholder: string | undefined;
    readonly isLoading: boolean;
    readonly rowXstyle?: stylex.StyleXArray<unknown>;
    readonly list: View.Input<M>;
  },
) => {
  const matches = parts.items.length;
  return withStyleX(
    elementOf(h, "div"),
    selectorListStyles.searchPanel,
  ).children(
    withStyleX(
      withThemeProps(elementOf(h, "div"), `${options.name}-search`, {}),
      [searchStyles.wrapper, options.rowXstyle],
    ).children(
      withStyleX(elementOf(h, "div"), searchStyles.field).children(
        Icon(h, {
          icon: "search",
          size: "sm",
          color: "secondary",
          xstyle: searchStyles.icon,
        }),
        parts.input !== undefined &&
          withStyleX(parts.input(h.input), searchStyles.input)
            .attr("aria-label", "Search options")
            .attr("placeholder", options.placeholder ?? "Search…")
            .attr("enterkeyhint", "search"),
        parts.clearSearch !== undefined &&
          clearButton(
            h,
            "Clear Search options",
            parts.clearSearch(elementOf(h, "button")),
          ),
      ),
    ),
    Divider(h),
    options.list,
    parts.status !== undefined &&
      withStyleX(
        parts.status(elementOf(h, "div")),
        visuallyHiddenStyles.visuallyHidden,
      ).children(
        parts.query !== "" &&
          matches > 0 &&
          !options.isLoading &&
          `${COUNT.format(matches)} ${matches === 1 ? "result" : "results"}`,
      ),
  );
};

export const selectorRows = <M, O extends OptionData>(
  h: Html.H<M>,
  parts: HeldSelectorParts,
  options: {
    readonly name: string;
    readonly listed: readonly SelectorListed<O>[];
    readonly row: (item: KitCombobox.ComboboxItem) => View.Content<M>;
    readonly emptyId?: string | undefined;
    readonly emptyText: View.Input<M>;
    readonly emptySearchText: View.Input<M>;
    readonly isLoading: boolean;
  },
) => {
  const shown = Map.groupBy(parts.items, ({ group }) => group);
  const drawn: (View.Content<M> | false)[] = [];
  let pendingDivider: View.Content<M> | false = false;
  options.listed.forEach((entry, index) => {
    const key = String(index);
    const typed = typeof entry !== "string" && !("value" in entry) && entry;
    if (typed !== false && typed.type === "divider") {
      pendingDivider =
        drawn.length > 0 &&
        parts.query === "" &&
        Divider(h, { xstyle: selectorListStyles.divider })
          .attr("aria-hidden", "true")
          .key(`divider-${key}`);
      return;
    }
    const items = shown.get(key) ?? [];
    if (items.length === 0) return;
    const title = typed === false ? undefined : typed.title;
    const rows = items.map(options.row);
    drawn.push(
      pendingDivider,
      ...(title === undefined
        ? rows
        : [
            parts.group({ element: elementOf(h, "div"), group: key }).children(
              withStyleX(
                withThemeProps(
                  parts.groupLabel({
                    element: elementOf(h, "div"),
                    group: key,
                  }),
                  `${options.name}-section-heading`,
                  {},
                ),
                selectorListStyles.sectionHeading,
              ).children(title),
              rows,
            ),
          ]),
    );
    pendingDivider = false;
  });
  const isEmpty = parts.items.length === 0 && !options.isLoading;
  const empty = withThemeProps(
    elementOf(h, "div"),
    `${options.name}-empty-state`,
    {},
  ).attr("id", options.emptyId);
  return [
    ...drawn,
    (parts.empty !== undefined || isEmpty) &&
      withStyleX(
        parts.empty?.(empty) ?? empty,
        isEmpty && selectorListStyles.emptyState,
      ).children(
        isEmpty &&
          (parts.query === "" ? options.emptyText : options.emptySearchText),
      ),
  ];
};
