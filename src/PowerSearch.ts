// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `PowerSearch`: a search bar whose tokens are filters, each a field,
 * an operator and a value, with the look of Astryx 0.7.35
 * `PowerSearch/PowerSearch.tsx`.
 *
 * It is this library's `Tokenizer`, whose list offers the config's fields, and
 * the kit's `Popover` around `PowerSearchFilterEditor`. The caller holds the
 * filters and stores what `Changed` gives; the component holds the typed text
 * and which filter is being edited. `createPowerSearchConfig` in
 * `powerSearchConfig.ts` makes a config from a list of fields, and
 * `applyFilters` there gives the rows that match.
 *
 * `presentation` swaps all of it for `PowerSearchSheet`.
 */

import { layerAnimations } from "@astryxdesign/core/Layer/layerAnimations.stylex";
import { layerTextReset } from "@astryxdesign/core/Layer/layerTextReset.stylex";
import { overlayPaddingReset } from "@astryxdesign/core/Layout/padding.stylex";
import * as stylex from "@stylexjs/stylex";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Schedule from "effect/Schedule";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Html from "effect/ui/html/Html";
import * as HtmlSubscription from "effect/ui/html/HtmlSubscription";
import * as KitPopover from "effect/ui/kit/Popover";
import * as Mount from "effect/ui/Mount";
import * as Subscription from "effect/ui/Subscription";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import { TakeFocus, TrackFocus } from "./focusMounts.ts";
import { Icon } from "./Icon.ts";
import type { IconName } from "./icons.ts";
import {
  elementOf,
  isRenderable,
  layerGutter,
  type OmittedProps,
  sharedOmissions,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { layerViewportInset } from "./layerViewportInset.stylex.ts";
import { popoverPositionerStyles, popoverStyles } from "./Popover.ts";
import {
  findField,
  findOperator,
  type OperatorValue,
  PartialFilter,
  type PowerSearchConfig,
  PowerSearchConfigProp,
  PowerSearchFilter,
} from "./powerSearchConfig.ts";
import { indexOfFilter } from "./powerSearchEdits.ts";
import {
  type PowerSearchEditorProps,
  PowerSearchFilterEditor,
} from "./PowerSearchFilterEditor.ts";
import { filterTextOf, readsClock } from "./powerSearchFormat.ts";
import {
  changeFields,
  DEFAULT_TOKEN_LENGTH,
  LookProp,
  type PowerSearchChangeType,
  PowerSearchEvents,
  type PowerSearchHeldLook,
  resultCount,
  suggestions,
} from "./powerSearchLook.ts";
import { PowerSearchSheet } from "./PowerSearchSheet.ts";
import type { Suggestion } from "./powerSearchSuggestions.ts";
import { PowerSearchToken } from "./PowerSearchToken.ts";
import { scoped, scopeOf, scopeReads } from "./scope.ts";
import { surfaceEdgeStyles } from "./surfaceEdge.ts";
import { Tokenizer } from "./Tokenizer.ts";
import { typeaheadItem } from "./Typeahead.ts";
import { VisuallyHidden } from "./VisuallyHidden.ts";

export {
  applyFilters,
  createPowerSearchConfig,
  type CustomEditorProps,
  type EnumItem,
  type FieldDefinition,
  type InferData,
  type OperatorValue,
  type PowerSearchConfig,
  type PowerSearchField,
  type PowerSearchItem,
  type PowerSearchOperator,
  type SearchSource,
} from "./powerSearchConfig.ts";
export type {
  PowerSearchChangeType,
  PowerSearchComponentOverride,
  PowerSearchComponents,
  PowerSearchSize,
} from "./powerSearchLook.ts";
export { PowerSearchEvents } from "./powerSearchLook.ts";
export {
  FilterValue,
  PartialFilter,
  PowerSearchFilter,
} from "./powerSearchConfig.ts";

// Copied from Astryx 0.7.35 `PowerSearch/PowerSearch.tsx`; its layer reads
// CSS anchor sizing, and here the kit's `--anchor-width`.
const styles = stylex.create({
  layer: {
    boxSizing: "border-box",
    width: "var(--anchor-width)",
    minWidth: stylex.firstThatWorks(
      `min(400px, ${layerViewportInset.maxInlineSize})`,
      `min(400px, ${layerViewportInset.maxInlineSizeFallback})`,
    ),
  },
});

const TYPE_ICONS: Readonly<Partial<Record<OperatorValue["type"], IconName>>> = {
  date_absolute: "calendar",
  date_range: "calendar",
  date_relative: "calendar",
  time: "clock",
  enum: "menu",
  enum_list: "menu",
};

export type PowerSearchPresentation = "popover" | "bottom-sheet" | "adaptive";

/** The props that draw the search, with Astryx's names and values. */
export interface PowerSearchLookProps<M> extends PowerSearchHeldLook {
  /** The fields and operators to filter by. Keep one object, not one per view. */
  readonly config: PowerSearchConfig;
  /** Drawn at the end of the field, after the result count. */
  readonly endContent?: View.Input<M>;
  /**
   * `popover` lists the fields under the input and edits a filter in a
   * popover. `bottom-sheet` makes the field one button that opens the filters
   * in sheets, where changes wait for Done; `menuWidth` has no use there.
   * `adaptive`, the default, is the sheets on a small screen with a finger.
   */
  readonly presentation?: PowerSearchPresentation | undefined;
}

type EventOf<Tag extends PowerSearchEvents["_tag"]> = Extract<
  PowerSearchEvents,
  { readonly _tag: Tag }
>;

export interface PowerSearchOptions<M> extends PowerSearchLookProps<M> {
  /** Names the instance under its parent; two searches there each need one. */
  readonly key?: string | undefined;
  readonly props: {
    readonly filters: readonly PowerSearchFilter[];
    readonly disabled?: boolean | undefined;
    /** Shows the filters without letting them change. */
    readonly readOnly?: boolean | undefined;
    readonly invalid?: boolean | undefined;
  };
  readonly onEmit?:
    | ((event: PowerSearchEvents) => M | undefined)
    | {
        readonly Changed: (event: EventOf<"Changed">) => M | undefined;
        readonly RequestedInputValue?:
          | ((event: EventOf<"RequestedInputValue">) => M | undefined)
          | undefined;
        /** Answer it by replacing the operator's `searchSource` items. */
        readonly RequestedSearch?:
          | ((event: EventOf<"RequestedSearch">) => M | undefined)
          | undefined;
      }
    | undefined;
  /** The message while `props.invalid`; "Invalid value", hidden, when left out. */
  readonly error?: string | undefined;
}

export const PowerSearchOmittedProps = {
  filters: { rule: "kit-owns-it", reason: "`props.filters`." },
  onChange: { rule: "kit-owns-it", reason: "The `Changed` event." },
  isDisabled: { rule: "kit-owns-it", reason: "`props.disabled`." },
  isReadOnly: { rule: "kit-owns-it", reason: "`props.readOnly`." },
  handleRef: sharedOmissions.ref,
  onFocus: { rule: "kit-owns-it", reason: "The kit's `Field` tracks focus." },
  onBlur: { rule: "kit-owns-it", reason: "The kit's `Field` tracks focus." },
  disabledMessage: {
    rule: "out-of-scope",
    reason: "A tooltip on the field, which `Tokenizer` leaves out too.",
  },
  tokenOverflowBehavior: {
    rule: "out-of-scope",
    reason:
      "The filter editor takes the focus, which would fold away the token it edits; the tokens wrap.",
  },
} satisfies OmittedProps;

const Editing = Schema.Struct({
  id: Schema.Number,
  filter: PartialFilter,
  token: Schema.NullOr(
    Schema.Struct({ index: Schema.Number, filter: PowerSearchFilter }),
  ),
  openingQuery: Schema.optional(Schema.String),
});

const editedIndex = (
  filters: readonly PowerSearchFilter[],
  editing: typeof Editing.Type | null,
): number | null =>
  editing === null || editing.token === null
    ? null
    : indexOfFilter(filters, editing.token.filter, editing.token.index);

const PowerSearchMessage = UiSchema.TaggedEnum({
  ReadClock: { now: Schema.DateTimeUtc },
  TypedText: { text: Schema.String },
  PickedRows: { ids: Schema.Array(Schema.String) },
  PressedToken: { index: Schema.Number },
  SavedFilter: { filter: Schema.NullOr(PowerSearchFilter) },
  LeftEditor: {},
  ChangedCompact: { isCompact: Schema.Boolean },
  ToggledSheet: { isOpen: Schema.Boolean },
  MovedFocus: { isFocused: Schema.Boolean },
  ChangedInSheet: changeFields,
  TypedInSheet: { text: Schema.String },
  SearchedValues: {
    field: Schema.String,
    operator: Schema.String,
    query: Schema.String,
  },
});
type PowerSearchMessage = typeof PowerSearchMessage.Type;

/** Astryx's compact touch screen, at its default breakpoints. */
const COMPACT_TOUCH_QUERY =
  "(width < 768px) and (pointer: coarse), (height < 500px) and (pointer: coarse)";

const tokenId = ({ field, operator }: PowerSearchFilter, index: number) =>
  `filter-${String(index)}-${field}-${operator}`;

const typeOf = (config: PowerSearchConfig, filter: PartialFilter) =>
  findOperator(findField(config, filter.field), filter.operator)?.value.type;

const HeldPowerSearch = Html.component({
  name: "AstryxPowerSearch",
  props: Schema.Struct({
    config: PowerSearchConfigProp,
    filters: Schema.Array(PowerSearchFilter),
    isDisabled: Schema.Boolean,
    isReadOnly: Schema.Boolean,
    isInvalid: Schema.Boolean,
    error: Schema.optional(Schema.String),
    hasEndContent: Schema.Boolean,
    look: LookProp,
    presentation: Schema.Literals(["popover", "bottom-sheet", "adaptive"]),
  }),
  model: Schema.Struct({
    text: Schema.String,
    isEditing: Schema.Boolean,
    editing: Schema.NullOr(Editing),
    now: Schema.Option(Schema.DateTimeUtc),
    announcement: Schema.String,
    isCompact: Schema.Boolean,
    /** Until the sheets have closed and given focus back. */
    isSheetOpen: Schema.Boolean,
    isFocused: Schema.Boolean,
    /** The control a swap of presentation draws takes the focus the old one had. */
    takesFocus: Schema.Boolean,
  }),
  message: PowerSearchMessage,
  events: PowerSearchEvents,
  slots: ["endContent"],
  restore: false,
  reads: scopeReads,
}).make({
  init: () => ({
    text: "",
    isEditing: false,
    editing: null,
    now: Option.none(),
    announcement: "",
    isCompact: false,
    isSheetOpen: false,
    isFocused: false,
    takesFocus: false,
  }),
  update: ($, message) => {
    const { model } = $;
    const { config, filters, look } = $.props;
    const isLocked = $.props.isDisabled || $.props.isReadOnly;
    const changed = (
      next: readonly PowerSearchFilter[],
      changeType: PowerSearchChangeType,
      index: number,
      announcement = "",
    ) =>
      $.set({ ...model, isEditing: false, announcement }).emit(
        PowerSearchEvents.Changed({ filters: next, changeType, index }),
      );
    const edit = (
      filter: PartialFilter,
      openingQuery?: string,
      token: (typeof Editing.Type)["token"] = null,
    ) =>
      $.set({
        ...model,
        isEditing: true,
        editing: {
          id: (model.editing?.id ?? 0) + 1,
          filter,
          token,
          openingQuery,
        },
      });
    const pick = ({ field, operator, value, openingQuery }: Suggestion) => {
      const filter = { field: field.key, operator: operator?.key };
      if (operator === undefined) return edit(filter);
      const complete =
        value ??
        (operator.value.type === "empty"
          ? ({ type: "empty" } as const)
          : undefined);
      if (complete !== undefined) {
        const added = { field: field.key, operator: operator.key };
        return changed(
          [...filters, { ...added, value: complete }],
          "add",
          filters.length,
        );
      }
      const isPlainText =
        operator.value.type === "string" &&
        operator.value.searchSource === undefined;
      return openingQuery !== undefined && isPlainText
        ? edit({
            ...filter,
            value: { type: "string", value: openingQuery },
          })
        : edit(filter, openingQuery);
    };
    return PowerSearchMessage.match(message, {
      ReadClock: ({ now }) => $.set({ ...model, now: Option.some(now) }),
      TypedText: ({ text }) =>
        $.set({ ...model, text }).emit(
          PowerSearchEvents.RequestedInputValue({ inputValue: text }),
        ),
      PickedRows: ({ ids }) => {
        if (isLocked) return model;
        const picked = new Set(ids);
        const tokens = new Set(filters.map(tokenId));
        const added = ids.find((id) => !tokens.has(id));
        if (added !== undefined) {
          const row = suggestions(config, model.text, look).find(
            ({ id }) => id === added,
          );
          return row === undefined ? model : pick(row);
        }
        const isKept = (filter: PowerSearchFilter, index: number) =>
          filter.isReadOnly === true || picked.has(tokenId(filter, index));
        const index = filters.findIndex((filter, at) => !isKept(filter, at));
        if (index === -1) return model;
        const kept = filters.filter(isKept);
        return changed(
          kept,
          "remove",
          index,
          ids.length > 0
            ? ""
            : kept.length > 0
              ? "Editable filters removed"
              : "All filters removed",
        );
      },
      PressedToken: ({ index }) => {
        const filter = filters[index];
        if (filter === undefined || isLocked || filter.isReadOnly === true)
          return model;
        const { field, operator } = filter;
        return typeOf(config, filter) === "empty" &&
          look.components?.empty?.Editor === undefined
          ? changed(
              filters.with(index, {
                field,
                operator,
                value: { type: "empty" },
              }),
              "edit",
              index,
            )
          : edit(filter, undefined, { index, filter });
      },
      SavedFilter: ({ filter }) => {
        const index = editedIndex(filters, model.editing);
        const left = $.set({ ...model, isEditing: false });
        if (index === null)
          return filter === null
            ? left
            : changed([...filters, filter], "add", filters.length);
        if (index === -1) return left;
        return filter === null
          ? changed(filters.toSpliced(index, 1), "remove", index)
          : changed(filters.with(index, filter), "edit", index);
      },
      LeftEditor: () => $.set({ ...model, isEditing: false }),
      ChangedCompact: ({ isCompact }) =>
        isCompact === model.isCompact
          ? model
          : model.isSheetOpen
            ? $.set({ ...model, isCompact })
            : $.set({
                ...model,
                isCompact,
                isEditing: false,
                takesFocus: model.isFocused || model.isEditing,
              }),
      ToggledSheet: ({ isOpen }) =>
        $.set({
          ...model,
          isSheetOpen: isOpen,
          takesFocus: isOpen ? model.takesFocus : !model.isCompact,
        }),
      MovedFocus: ({ isFocused }) => $.set({ ...model, isFocused }),
      TypedInSheet: ({ text }) =>
        $.emit(PowerSearchEvents.RequestedInputValue({ inputValue: text })),
      ChangedInSheet: (change) => $.emit(PowerSearchEvents.Changed(change)),
      SearchedValues: ({ field, operator, query }) =>
        $.emit(PowerSearchEvents.RequestedSearch({ field, operator, query })),
    });
  },
  subscriptions: ({ model, props }) => [
    props.presentation === "adaptive" &&
      HtmlSubscription.onMediaQuery(COMPACT_TOUCH_QUERY, (isCompact) =>
        PowerSearchMessage.ChangedCompact({ isCompact }),
      ),
    (model.isSheetOpen ||
      props.filters.some(
        ({ value }) => value.type === "date_range" && readsClock(value.value),
      )) &&
      Subscription.make(
        "clock",
        Stream.fromEffectSchedule(
          Effect.map(DateTime.now, (now) =>
            PowerSearchMessage.ReadClock({ now }),
          ),
          Schedule.spaced("1 minute"),
        ),
      ),
  ],
  view: (own, model) => {
    const h = scoped(own);
    const { config, filters, isDisabled, isReadOnly, look } = h.props;
    const { components, timezoneID } = look;
    const maxLength = look.maxTokenLength ?? DEFAULT_TOKEN_LENGTH;
    const now = Option.getOrUndefined(model.now);
    if (
      h.props.presentation === "bottom-sheet" ||
      (h.props.presentation === "adaptive" &&
        (model.isCompact || model.isSheetOpen))
    ) {
      return PowerSearchSheet(h, {
        config,
        filters,
        isDisabled,
        isReadOnly,
        isInvalid: h.props.isInvalid,
        error: h.props.error,
        look,
        now,
        endContent: h.props.hasEndContent && h.slots.endContent,
        onChange: (change) => PowerSearchMessage.ChangedInSheet(change),
        onType: (text) => PowerSearchMessage.TypedInSheet({ text }),
        onSearch: (search) => PowerSearchMessage.SearchedValues(search),
        onToggle: (isOpen) => PowerSearchMessage.ToggledSheet({ isOpen }),
        takesFocus: model.takesFocus,
        onFocusMove: (isFocused) =>
          PowerSearchMessage.MovedFocus({ isFocused }),
      });
    }
    const anchorId = h.id("power-search");
    const buttonId = (index: number) => h.id("token", String(index));
    const tokens = filters.map((filter, index) => {
      const field = findField(config, filter.field);
      const operator = findOperator(field, filter.operator);
      const { full } = filterTextOf(filter, field, operator, {
        maxLength,
        timezoneID,
        now: model.now,
      });
      return {
        id: tokenId(filter, index),
        index,
        filter,
        field,
        operator,
        full,
      };
    });
    const rows = suggestions(config, model.text, look);
    const rowsById = new Map(rows.map((row) => [row.id, row]));
    const tokensById = new Map(tokens.map((token) => [token.id, token]));
    const editingType =
      model.editing === null ? undefined : typeOf(config, model.editing.filter);
    const EditorOverride =
      editingType === undefined ? undefined : components?.[editingType]?.Editor;

    const openIndex = editedIndex(filters, model.editing);

    const editor = () => {
      const { editing } = model;
      if (editing === null) return null;
      const props: PowerSearchEditorProps<PowerSearchMessage> = {
        config,
        filter: editing.filter,
        mode: editing.token === null ? "create" : "edit",
        onSave: (filter) => PowerSearchMessage.SavedFilter({ filter }),
        onCancel: () => PowerSearchMessage.LeftEditor(),
        onSearch: (search) => PowerSearchMessage.SearchedValues(search),
        saveButtonLabel: look.popoverSaveButtonLabel,
        isReadOnly,
        timezoneID,
        maxOperatorMenuItems: look.maxOperatorMenuItems,
        openingQuery: editing.openingQuery,
      };
      return elementOf(h, "div")
        .key(String(editing.id))
        .children(
          EditorOverride === undefined
            ? PowerSearchFilterEditor(h, { ...props, key: String(editing.id) })
            : EditorOverride(h, props),
        );
    };

    return KitPopover.Popover(h, {
      props: {
        open: model.isEditing && openIndex !== -1,
        anchor: anchorId,
        triggerId:
          openIndex === null || openIndex === -1 ? null : buttonId(openIndex),
        side: "bottom",
        align: "start",
        sideOffset: 4,
        collisionPadding: layerGutter(scopeOf(h)),
        initialFocus: EditorOverride !== undefined || editingType === "nested",
      },
      onEmit: {
        RequestedOpen: ({ triggerId }) =>
          PowerSearchMessage.PressedToken({
            index: tokens.findIndex(
              ({ index }) => buttonId(index) === triggerId,
            ),
          }),
        RequestedClose: () => PowerSearchMessage.LeftEditor(),
        Settled: ({ open }) =>
          open ? undefined : PowerSearchMessage.LeftEditor(),
      },
      view: (popover) =>
        withThemeProps(elementOf(h, "div"), "power-search", {})
          .id(anchorId)
          .onMount(
            TrackFocus().pipe(
              Mount.map((isFocused) =>
                PowerSearchMessage.MovedFocus({ isFocused }),
              ),
            ),
          )
          .children(
            Tokenizer(h, {
              label: look.label ?? "Search",
              isLabelHidden: look.isLabelHidden !== false,
              size: look.size,
              status: look.status,
              statusVariant: look.statusVariant,
              startIcon: look.startIcon,
              hasAutoFocus: look.hasAutoFocus,
              menuWidth: look.menuWidth,
              containerXstyle: look.xstyle,
              hasClear:
                look.hasClear !== false &&
                (filters.length === 0 ||
                  filters.some((filter) => filter.isReadOnly !== true)),
              error: h.props.error,
              element: popover.finalFocus(
                model.takesFocus ? h.input.onMount(TakeFocus()) : h.input,
              ),
              props: {
                value: tokens.map(({ id }) => id),
                items: tokens.map(({ id, full }) => ({
                  value: id,
                  label: full,
                })),
                filteredItems: rows.map(({ id, label, group }) => ({
                  value: id,
                  label,
                  group,
                })),
                placeholder:
                  filters.length === 0
                    ? (look.placeholder ?? "Search…")
                    : undefined,
                disabled: isDisabled,
                readOnly: isReadOnly,
                invalid: h.props.isInvalid,
              },
              onEmit: {
                Picked: ({ value }) =>
                  Array.isArray(value)
                    ? PowerSearchMessage.PickedRows({ ids: value })
                    : undefined,
                RequestedInputValue: ({ inputValue }) =>
                  PowerSearchMessage.TypedText({ text: inputValue }),
              },
              renderItem: ({ value, label }) => {
                const row = rowsById.get(value);
                const type = row?.operator?.value.type;
                return typeaheadItem(h, {
                  label,
                  icon: Icon(h, {
                    icon:
                      row?.field.icon ?? (type && TYPE_ICONS[type]) ?? "search",
                    size: "sm",
                    color: "secondary",
                  }),
                  description: row?.field.description,
                });
              },
              renderToken: ({ value }, { removeElement }) => {
                const token = tokensById.get(value);
                if (token === undefined) return null;
                const { filter, field, operator, index } = token;
                const type = operator?.value.type;
                const canChange =
                  !isDisabled && !isReadOnly && filter.isReadOnly !== true;
                const override = type && components?.[type];
                const opensEditor =
                  type !== "empty" || override?.Editor !== undefined;
                return (override?.Token ?? PowerSearchToken)(h, {
                  filter,
                  field,
                  operator,
                  maxLength,
                  size: look.size,
                  isDisabled,
                  timezoneID,
                  now,
                  onPress:
                    canChange && !opensEditor
                      ? PowerSearchMessage.PressedToken({ index })
                      : undefined,
                  pressElement:
                    canChange && opensEditor
                      ? popover.trigger({
                          // Its own handler keeps the press from the kit's chip,
                          // which would move focus to the input and so ask the
                          // open editor to close.
                          element: elementOf(h, "button")
                            .id(buttonId(index))
                            .on("mousedown", () => undefined),
                        })
                      : undefined,
                  removeElement: canChange ? removeElement : undefined,
                });
              },
              endContent: (look.resultCount !== undefined ||
                h.props.hasEndContent) && [
                look.resultCount !== undefined &&
                  resultCount(h, look.resultCount),
                h.slots.endContent,
              ],
            }),
            VisuallyHidden(h)
              .attr("role", "status")
              .children(model.announcement),
            popover.portal(elementOf(h, "div"))?.children(
              popover
                .positioner(
                  withStyleX(elementOf(h, "div"), [
                    layerTextReset.reset,
                    overlayPaddingReset.reset,
                    popoverPositionerStyles.base,
                  ]),
                )
                .children(
                  withStyleX(
                    withThemeProps(
                      popover.popup(elementOf(h, "div")),
                      "popover",
                      {},
                    ),
                    [
                      surfaceEdgeStyles.edgeWithFocusRing,
                      popoverStyles.contentWrapper,
                      popoverStyles.surface,
                      styles.layer,
                      layerAnimations.below,
                    ],
                  )
                    .attr(
                      "aria-label",
                      tokens[openIndex ?? -1]?.full ??
                        findField(config, model.editing?.filter.field ?? "")
                          ?.label,
                    )
                    .children(editor()),
                ),
            ),
          ),
    });
  },
});

/**
 * A search bar of filters with Astryx's look: a token per filter, which opens
 * its editor when pressed, an input whose list offers the config's fields and
 * complete filters, the result count and the clear button.
 */
export const PowerSearch = <M>(
  h: Html.H<M>,
  options: PowerSearchOptions<M>,
) => {
  const {
    key,
    config,
    props,
    onEmit,
    error,
    endContent,
    presentation = "adaptive",
    ...look
  } = options;
  return HeldPowerSearch(h, {
    key,
    props: {
      config,
      filters: props.filters,
      isDisabled: props.disabled === true,
      isReadOnly: props.readOnly === true,
      isInvalid: props.invalid === true,
      error,
      hasEndContent: isRenderable(endContent),
      look,
      presentation,
    },
    slots: { endContent },
    onEmit:
      typeof onEmit === "function"
        ? onEmit
        : {
            Changed: (event) => onEmit?.Changed(event),
            RequestedInputValue: (event) =>
              onEmit?.RequestedInputValue?.(event),
            RequestedSearch: (event) => onEmit?.RequestedSearch?.(event),
          },
  });
};
