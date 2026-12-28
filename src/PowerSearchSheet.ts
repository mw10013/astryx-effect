// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * `PowerSearch`'s `bottom-sheet` presentation, with the look of Astryx 0.7.35
 * `PowerSearch/PowerSearchBottomSheet.tsx`: the field is one button with the
 * filters as plain tokens, and it opens this library's `BottomSheet`s.
 * Filters lists them, Add filter lists the fields, and a third sheet is the
 * editor of one filter.
 *
 * Each sheet is drawn in the content of the one that opened it, so the kit's
 * `Drawer` stacks them, closes only the top one and gives focus back. With no
 * filter yet the button opens Add filter with no sheet beneath.
 *
 * The filters are a draft. Done sends each edit, in order, on the app's
 * latest filters; closing a changed draft asks first.
 *
 * Differs from Astryx: a list's control in the editor keeps its popover, and a
 * field's "More" row opens the editor and not a sheet of its own; an `Editor`
 * override draws the whole sheet below its title; arrow keys don't move from
 * the search to its rows; a drag on the rows doesn't close the keyboard; and
 * a press outside doesn't answer a question.
 */

import { containerPaddingInlineVarStyles } from "@astryxdesign/core/Layout/padding.stylex";
import {
  colorVars,
  fontWeightVars,
  sizeVars,
  spacingVars,
  typeScaleVars,
  typographyVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as DateTime from "effect/DateTime";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as HtmlCommand from "effect/ui/html/HtmlCommand";
import * as KitForm from "effect/ui/kit/Form";
import * as Renderer from "effect/ui/Renderer";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import { BottomSheet, type BottomSheetParts } from "./BottomSheet.ts";
import { Button } from "./Button.ts";
import { AlertDialog } from "./Dialog.ts";
import { EmptyState } from "./EmptyState.ts";
import {
  attachedStatusIcon,
  statusBoxStyles,
  TextField,
  wrapperStyles,
} from "./fieldParts.ts";
import type { Glyph } from "./glyph.ts";
import { Heading } from "./Heading.ts";
import { Icon } from "./Icon.ts";
import { IconButton } from "./IconButton.ts";
import {
  type ElementOf,
  elementOf,
  isRenderable,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { Layout, LayoutContent, LayoutFooter } from "./Layout.ts";
import { List } from "./List.ts";
import {
  defaultOperatorOf,
  findField,
  findOperator,
  PartialFilter,
  type PowerSearchConfig,
  PowerSearchConfigProp,
  type PowerSearchField,
  PowerSearchFilter,
} from "./powerSearchConfig.ts";
import {
  type FilterChange,
  FilterEdit,
  isSameFilters,
  replayEdits,
} from "./powerSearchEdits.ts";
import {
  type PowerSearchEditorProps,
  PowerSearchFilterEditor,
  type PowerSearchQuery,
} from "./PowerSearchFilterEditor.ts";
import { filterTextOf } from "./powerSearchFormat.ts";
import {
  changeFields,
  DEFAULT_TOKEN_LENGTH,
  LookProp,
  type PowerSearchHeldLook,
  resultCount,
  suggestions,
} from "./powerSearchLook.ts";
import type { Suggestion } from "./powerSearchSuggestions.ts";
import { PowerSearchToken } from "./PowerSearchToken.ts";
import { Text } from "./Text.ts";
import { TextInput } from "./TextInput.ts";
import { VisuallyHidden } from "./VisuallyHidden.ts";
import { VStack } from "./VStack.ts";

const COARSE = "@media (pointer: coarse)";
const HIT_INSET = "--_power-search-sheet-hit-inset";
const HIT_CONTENT = "--_power-search-sheet-hit-content";

// Copied from Astryx 0.7.35 `PowerSearch/PowerSearch.tsx`.
const triggerSizeStyles = stylex.create({
  sm: { minHeight: sizeVars["--size-element-sm"] },
  md: { minHeight: sizeVars["--size-element-md"] },
  lg: { minHeight: sizeVars["--size-element-lg"] },
});

// Copied from Astryx 0.7.35 `PowerSearch/PowerSearch.tsx`.
const triggerStyles = stylex.create({
  wrapper: {
    position: "relative",
    flexWrap: "nowrap",
    gap: spacingVars["--spacing-1"],
    height: "auto",
    cursor: {
      default: "pointer",
      ':is([aria-disabled="true"])': "default",
    },
  },
  wrapperWithTokens: {
    paddingBlock: `calc(${spacingVars["--spacing-1"]} - 1px)`,
    paddingInline: `calc(${spacingVars["--spacing-1"]} - 1px)`,
  },
  contentSection: {
    position: "relative",
    minWidth: 0,
    flexGrow: 1,
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap",
    columnGap: spacingVars["--spacing-1"],
    rowGap: `calc(${spacingVars["--spacing-1"]} - 1px)`,
  },
  startIconWithTokens: {
    marginInlineStart: `calc(${spacingVars["--spacing-2"]} - ${spacingVars["--spacing-1"]} + 1px)`,
  },
  trigger: {
    appearance: "none",
    flex: "1 1 40px",
    minWidth: "40px",
    alignSelf: "stretch",
    display: "flex",
    alignItems: "center",
    paddingBlock: 0,
    paddingInline: spacingVars["--spacing-1"],
    margin: 0,
    borderWidth: 0,
    borderStyle: "none",
    backgroundColor: "transparent",
    color: colorVars["--color-text-secondary"],
    fontFamily: typographyVars["--font-family-body"],
    fontSize: typeScaleVars["--text-body-size"],
    lineHeight: typeScaleVars["--text-body-leading"],
    textAlign: "start",
    whiteSpace: "nowrap",
    cursor: {
      default: "pointer",
      ':is([aria-disabled="true"])': "default",
    },
    outline: "none",
  },
  placeholder: {
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  triggerWithTokens: {
    position: "absolute",
    inset: 0,
    minWidth: 0,
    paddingBlock: 0,
    paddingInline: 0,
  },
  endSection: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-2"],
    flexShrink: 0,
    paddingInlineEnd: spacingVars["--spacing-1"],
  },
});

// Copied from Astryx 0.7.35 `PowerSearch/PowerSearchBottomSheet.tsx`, with
// `title` and `mirror`, Astryx's `rtlStyles.mirror`.
const styles = stylex.create({
  touchAction: { minHeight: 44 },
  touchHitArea: {
    [HIT_INSET]: {
      default: "0px",
      [COARSE]: "min(0px, calc((100% - 44px) / 2))",
    },
    [HIT_CONTENT]: { default: "none", [COARSE]: '""' },
    "::after": {
      content: `var(${HIT_CONTENT})`,
      position: "absolute",
      inset: `var(${HIT_INSET})`,
    },
  },
  sheet: {
    display: "flex",
    flexDirection: "column",
    minHeight: "100%",
    isolation: "isolate",
  },
  sheetWithFixedFooter: { height: "100%", overflow: "hidden" },
  header: {
    position: "sticky",
    insetBlockStart: 0,
    zIndex: 1,
    display: "flex",
    flexDirection: "column",
    gap: spacingVars["--spacing-3"],
    paddingBlockEnd: spacingVars["--spacing-3"],
    paddingInline: spacingVars["--spacing-4"],
    backgroundColor: colorVars["--color-background-surface"],
  },
  headerScrollsToTop: {
    marginBlockStart: `calc(-1 * ${spacingVars["--spacing-6"]})`,
    paddingBlockStart: spacingVars["--spacing-6"],
  },
  headerRow: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-2"],
  },
  headerText: {
    minWidth: 0,
    flexGrow: 1,
    display: "flex",
    flexDirection: "column",
  },
  title: { outline: "none" },
  scrollViewport: {
    flexGrow: 1,
    minHeight: 0,
    overflowY: "auto",
    overscrollBehaviorY: "contain",
  },
  scrollContent: {
    minHeight: "100%",
    display: "flex",
    flexDirection: "column",
    gap: spacingVars["--spacing-4"],
    paddingInline: spacingVars["--spacing-4"],
    paddingBlockEnd: spacingVars["--spacing-4"],
  },
  footer: {
    position: "relative",
    zIndex: 1,
    flexShrink: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacingVars["--spacing-2"],
    paddingBlock: spacingVars["--spacing-3"],
    paddingInline: spacingVars["--spacing-4"],
    backgroundColor: colorVars["--color-background-surface"],
  },
  equalAction: { flexGrow: 1, flexBasis: 0, minWidth: 0, minHeight: 44 },
  soleAction: { flexGrow: 1 },
  empty: { paddingBlock: spacingVars["--spacing-6"], textAlign: "center" },
  emptyState: {
    flexGrow: 1,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  rowValue: { fontWeight: fontWeightVars["--font-weight-bold"] },
  mirror: {
    transform: { default: null, ':is([dir="rtl"] *)': "scaleX(-1)" },
  },
});

// Copied from Astryx 0.7.35 `PowerSearch/PowerSearchBottomSheet.tsx`.
const PLUS: Glyph = {
  attrs: {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "1.5",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
  },
  nodes: [
    ["path", { d: "M5 12h14" }],
    ["path", { d: "M12 5v14" }],
  ],
};

/** Fewer fields than this are all on screen, with no search. */
const SEARCHABLE_FIELD_COUNT = 8;

const Trigger = Renderer.ref<HTMLButtonElement>(
  "AstryxPowerSearchSheet.trigger",
);
const AddButton = Renderer.ref<HTMLButtonElement>("AstryxPowerSearchSheet.add");
const RemoveButton = Renderer.ref<HTMLButtonElement>(
  "AstryxPowerSearchSheet.remove",
);

const focus = (ref: typeof Trigger) =>
  HtmlCommand.Focus.make({ ref, options: { preventScroll: true } });

const Row = Schema.Struct({ id: Schema.Number, filter: PowerSearchFilter });
type Row = typeof Row.Type;

const Step = Schema.Literals(["closed", "manage", "fields", "value"]);

const SheetMessage = UiSchema.TaggedEnum({
  PressedTrigger: {},
  FocusedTrigger: {},
  PressedAdd: {},
  PickedField: { field: Schema.String },
  TypedQuery: { query: Schema.String },
  PickedSuggestion: { id: Schema.String },
  SubmittedSearch: {},
  PressedRow: { id: Schema.Number },
  PressedRemove: { id: Schema.Number },
  SavedFilter: { filter: Schema.NullOr(PowerSearchFilter) },
  LeftStep: { step: Step },
  SettledSheets: {},
  PressedDone: {},
  PressedClear: {},
  AnsweredClear: { isConfirmed: Schema.Boolean },
  AnsweredDiscard: { isConfirmed: Schema.Boolean },
  SearchedValues: {
    field: Schema.String,
    operator: Schema.String,
    query: Schema.String,
  },
});
type SheetMessage = typeof SheetMessage.Type;

const SheetEvents = UiSchema.TaggedEnum({
  Changed: changeFields,
  Typed: { text: Schema.String },
  Searched: {
    field: Schema.String,
    operator: Schema.String,
    query: Schema.String,
  },
  Toggled: { isOpen: Schema.Boolean },
});

const contentOperatorOf = (config: PowerSearchConfig) =>
  config.contentSearchFieldKey === undefined
    ? undefined
    : defaultOperatorOf(findField(config, config.contentSearchFieldKey));

const hasContentSearch = (config: PowerSearchConfig) =>
  contentOperatorOf(config)?.value.type === "string";

/** Whether picking a field is the whole filter. */
const isImmediate = ({ operators: [operator, ...others] }: PowerSearchField) =>
  others.length === 0 && operator?.value.type === "empty";

const matchingFields = (
  config: PowerSearchConfig,
  query: string,
  { maxSearchResults = 10 }: PowerSearchHeldLook,
): readonly PowerSearchField[] => {
  const text = query.trim().toLowerCase();
  return text === ""
    ? config.fields
    : config.fields
        .filter(({ label, typeaheadAliases = [] }) =>
          [label, ...typeaheadAliases].some((name) =>
            name.toLowerCase().includes(text),
          ),
        )
        .slice(0, maxSearchResults);
};

/** The fields under their headings, those without one first. */
const groupsOf = (fields: readonly PowerSearchField[]) => {
  const groups = Map.groupBy(fields, ({ group }) => group);
  const ungrouped = groups.get(undefined);
  groups.delete(undefined);
  return [
    ...(ungrouped === undefined ? [] : ([["General", ungrouped]] as const)),
    ...groups,
  ];
};

const HeldSheet = Html.component({
  name: "AstryxPowerSearchSheet",
  props: Schema.Struct({
    config: PowerSearchConfigProp,
    filters: Schema.Array(PowerSearchFilter),
    isDisabled: Schema.Boolean,
    isReadOnly: Schema.Boolean,
    isInvalid: Schema.Boolean,
    error: Schema.optional(Schema.String),
    hasEndContent: Schema.Boolean,
    now: Schema.Option(Schema.DateTimeUtc),
    look: LookProp,
  }),
  model: Schema.Struct({
    step: Step,
    /** Add filter opened from the field itself, with no Filters beneath. */
    isDirect: Schema.Boolean,
    rows: Schema.Array(Row),
    nextId: Schema.Number,
    initial: Schema.Array(PowerSearchFilter),
    edits: Schema.Array(FilterEdit),
    /** Kept while its sheet closes. */
    draft: Schema.NullOr(
      Schema.Struct({
        key: Schema.Number,
        rowId: Schema.NullOr(Schema.Number),
        filter: PartialFilter,
        openingQuery: Schema.optional(Schema.String),
      }),
    ),
    query: Schema.String,
    question: Schema.NullOr(Schema.Literals(["clear", "discard"])),
    announcement: Schema.String,
  }),
  message: SheetMessage,
  events: SheetEvents,
  slots: ["endContent"],
  restore: false,
}).make({
  init: () => ({
    step: "closed" as const,
    isDirect: false,
    rows: [],
    nextId: 0,
    initial: [],
    edits: [],
    draft: null,
    query: "",
    question: null,
    announcement: "",
  }),
  update: ($, message) => {
    const { model } = $;
    const { config, filters, look, isDisabled, isReadOnly } = $.props;
    const { rows } = model;
    const isLocked = isDisabled || isReadOnly;
    const nameOf = ({ field, operator, value }: PowerSearchFilter) =>
      describe($.props, { field, operator, value }).full;
    const close = () =>
      $.set({ ...model, step: "closed", question: null })
        .emit(SheetEvents.Toggled({ isOpen: false }))
        .run(focus(Trigger).pipe(Command.asNoop));
    const isChanged = !isSameFilters(
      model.initial,
      rows.map(({ filter }) => filter),
    );
    const add = (filter: PowerSearchFilter) =>
      $.set({
        ...model,
        step: "manage",
        query: "",
        rows: [...rows, { id: model.nextId, filter }],
        nextId: model.nextId + 1,
        edits: [...model.edits, { type: "add", filter }],
        announcement: `Added ${nameOf(filter)}`,
      });
    const remove = (id: number) => {
      const index = rows.findIndex((row) => row.id === id);
      const row = rows[index];
      if (row === undefined || isLocked || row.filter.isReadOnly === true)
        return model;
      const kept = rows.toSpliced(index, 1);
      const editable = kept.filter(({ filter }) => filter.isReadOnly !== true);
      const next =
        editable.find((other) => kept.indexOf(other) >= index) ??
        editable.at(-1);
      return $.set({
        ...model,
        step: "manage",
        rows: kept,
        edits: [...model.edits, { type: "remove", filters: [row.filter] }],
        announcement: `Removed ${nameOf(row.filter)}`,
      }).run(
        focus(next === undefined ? AddButton : RemoveButton.at(next.id)).pipe(
          Command.asNoop,
        ),
      );
    };
    const edit = (
      filter: PartialFilter,
      rowId: number | null = null,
      openingQuery?: string,
    ) =>
      $.set({
        ...model,
        step: "value",
        draft: {
          key: (model.draft?.key ?? 0) + 1,
          rowId,
          filter,
          openingQuery,
        },
      });
    const pick = ({ field, operator, value, openingQuery }: Suggestion) => {
      if (operator === undefined) return edit({ field: field.key });
      const filter = { field: field.key, operator: operator.key };
      const complete =
        value ??
        (isImmediate(field) ? ({ type: "empty" } as const) : undefined);
      if (complete !== undefined) return add({ ...filter, value: complete });
      const isPlainText =
        operator.value.type === "string" &&
        operator.value.searchSource === undefined;
      return openingQuery !== undefined && isPlainText
        ? edit({ ...filter, value: { type: "string", value: openingQuery } })
        : edit(filter, null, openingQuery);
    };
    const pickSuggestion = (
      isPicked: (row: Suggestion, index: number) => boolean,
    ) => {
      const row = suggestions(config, model.query, look).find(isPicked);
      return row === undefined || isLocked ? model : pick(row);
    };
    return SheetMessage.match(message, {
      PressedTrigger: () =>
        isDisabled
          ? model
          : $.run(
              focus(Trigger).pipe(
                Command.map(() => SheetMessage.FocusedTrigger()),
              ),
            ),
      FocusedTrigger: () => {
        const isDirect = filters.length === 0 && !isLocked;
        return $.set({
          ...model,
          step: isDirect ? "fields" : "manage",
          isDirect,
          rows: filters.map((filter, id) => ({ id, filter })),
          nextId: filters.length,
          initial: filters,
          edits: [],
          draft: null,
          query: "",
          question: null,
          announcement: "",
        }).emit(SheetEvents.Toggled({ isOpen: true }));
      },
      PressedAdd: () =>
        isLocked
          ? model
          : $.set({ ...model, step: "fields", isDirect: false, query: "" }),
      PickedField: ({ field: key }) => {
        const field = findField(config, key);
        return field === undefined || isLocked
          ? model
          : pick({
              id: key,
              label: field.label,
              field,
              operator: defaultOperatorOf(field),
            });
      },
      TypedQuery: ({ query }) => {
        const next = $.set({ ...model, query });
        return hasContentSearch(config)
          ? next.emit(SheetEvents.Typed({ text: query }))
          : next;
      },
      PickedSuggestion: ({ id }) => pickSuggestion((row) => row.id === id),
      SubmittedSearch: () =>
        hasContentSearch(config)
          ? pickSuggestion((_, index) => index === 0)
          : model,
      PressedRow: ({ id }) => {
        const row = rows.find((other) => other.id === id);
        if (row === undefined || isLocked || row.filter.isReadOnly === true)
          return model;
        const { filter } = row;
        return findOperator(findField(config, filter.field), filter.operator)
          ?.value.type === "empty"
          ? remove(id)
          : edit(filter, id);
      },
      PressedRemove: ({ id }) => remove(id),
      SavedFilter: ({ filter }) => {
        const rowId = model.draft?.rowId ?? null;
        if (isLocked) return $.set({ ...model, step: "manage" });
        if (rowId === null)
          return filter === null
            ? $.set({ ...model, step: "manage" })
            : add(filter);
        if (filter === null) return remove(rowId);
        const from = rows.find(({ id }) => id === rowId)?.filter;
        return from === undefined
          ? $.set({ ...model, step: "manage" })
          : $.set({
              ...model,
              step: "manage",
              rows: rows.map((row) =>
                row.id === rowId ? { ...row, filter } : row,
              ),
              edits: [...model.edits, { type: "edit", from, to: filter }],
            });
      },
      LeftStep: ({ step }) => {
        if (step !== model.step) return model;
        if (step === "value")
          return $.set({
            ...model,
            step:
              model.draft === null || model.draft.rowId !== null
                ? "manage"
                : "fields",
          });
        if (step === "fields" && !model.isDirect)
          return $.set({ ...model, step: "manage" });
        return isChanged ? $.set({ ...model, question: "discard" }) : close();
      },
      SettledSheets: () =>
        isDisabled && model.step !== "closed" ? close() : model,
      PressedDone: () =>
        (isChanged && !isLocked
          ? replayEdits(filters, model.edits)
          : []
        ).reduce(
          (next, change) => next.emit(SheetEvents.Changed(change)),
          close(),
        ),
      PressedClear: () => $.set({ ...model, question: "clear" }),
      AnsweredClear: ({ isConfirmed }) => {
        const removed = rows.filter(({ filter }) => filter.isReadOnly !== true);
        if (!isConfirmed || isLocked || removed.length === 0)
          return $.set({ ...model, question: null });
        const kept = rows.filter(({ filter }) => filter.isReadOnly === true);
        return $.set({
          ...model,
          question: null,
          rows: kept,
          edits: [
            ...model.edits,
            { type: "remove", filters: removed.map(({ filter }) => filter) },
          ],
          announcement:
            kept.length > 0
              ? "Editable filters removed"
              : "All filters removed",
        }).run(focus(AddButton).pipe(Command.asNoop));
      },
      AnsweredDiscard: ({ isConfirmed }) =>
        isConfirmed ? close() : $.set({ ...model, question: null }),
      SearchedValues: ({ field, operator, query }) =>
        $.emit(SheetEvents.Searched({ field, operator, query })),
    });
  },
  view: (h, model) => {
    const { config, filters, isDisabled, isReadOnly, look, now } = h.props;
    const { step, draft, rows } = model;
    const isLocked = isDisabled || isReadOnly;
    const isNew = draft?.rowId === null;
    const isContentSearch = hasContentSearch(config);
    const isChanged = !isSameFilters(
      model.initial,
      rows.map(({ filter }) => filter),
    );

    const sheet = (
      name: Exclude<typeof step, "closed">,
      open: boolean,
      label: string,
      view: (parts: BottomSheetParts) => ElementOf<SheetMessage, "div">,
    ) =>
      BottomSheet(
        h,
        {
          key: name,
          label,
          height: "tall",
          padding: 0,
          props: { open: open && !isDisabled },
          onEmit: {
            RequestedOpen: () => undefined,
            RequestedClose: () => SheetMessage.LeftStep({ step: name }),
            Settled: ({ open: isOpen }) =>
              isOpen ? undefined : SheetMessage.SettledSheets(),
            Snapped: () => undefined,
          },
        },
        view,
      );

    // The title takes the focus, so the on-screen keyboard stays down.
    const header = (
      parts: BottomSheetParts,
      title: string,
      action?: View.Input<SheetMessage>,
    ) =>
      withStyleX(elementOf(h, "div"), styles.headerRow).children(
        withStyleX(elementOf(h, "div"), styles.headerText).children(
          parts
            .initialFocus(
              Heading(h, { level: 3, maxLines: 1, xstyle: styles.title }),
            )
            .attr("tabindex", "-1")
            .children(title),
        ),
        action,
      );

    const listSheet = (parts: {
      readonly header: View.Input<SheetMessage>;
      readonly body: View.Input<SheetMessage>;
      readonly footer: View.Input<SheetMessage>;
      /** The sheets and questions that open over this one. */
      readonly layers: readonly View.Input<SheetMessage>[];
    }) =>
      withStyleX(elementOf(h, "div"), [
        styles.sheet,
        styles.sheetWithFixedFooter,
      ]).children(
        withStyleX(elementOf(h, "div"), styles.header).children(parts.header),
        withStyleX(elementOf(h, "div"), styles.scrollViewport).children(
          withStyleX(elementOf(h, "div"), [
            styles.scrollContent,
            containerPaddingInlineVarStyles[4],
          ]).children(parts.body),
        ),
        isRenderable(parts.footer) &&
          withStyleX(elementOf(h, "div"), styles.footer).children(parts.footer),
        ...parts.layers,
      );

    const addButton = (isProminent: boolean) =>
      Button(h, {
        label: "Add filter",
        icon: Icon(h, { icon: PLUS, size: "sm" }),
        isIconOnly: !isProminent,
        variant: isProminent ? "primary" : "secondary",
        size: isProminent ? "lg" : "md",
        xstyle: styles.touchHitArea,
        onPress: SheetMessage.PressedAdd(),
      }).ref(AddButton);

    const question = (
      name: "clear" | "discard",
      text: {
        readonly title: string;
        readonly description: string;
        readonly confirm: string;
        readonly cancel: string;
      },
      answer: (isConfirmed: boolean) => SheetMessage,
    ) =>
      AlertDialog(
        h,
        {
          key: `question-${name}`,
          width: 400,
          props: { open: model.question === name },
          onEmit: {
            RequestedOpen: () => undefined,
            RequestedClose: () => answer(false),
            Settled: () => undefined,
          },
        },
        (dialog) =>
          Layout(h, {
            content: LayoutContent(h).children(
              dialog.title(Heading(h, { level: 2 })).children(text.title),
              dialog
                .description(
                  Text(h, { as: "p", type: "body", color: "secondary" }),
                )
                .children(text.description),
            ),
            footer: LayoutFooter(
              h,
              {},
              VStack(h, { gap: 4, hAlign: "stretch" }).children(
                Button(h, {
                  label: text.confirm,
                  variant: "destructive",
                  size: "lg",
                  width: "100%",
                  onPress: answer(true),
                }),
                Button(h, {
                  label: text.cancel,
                  variant: "secondary",
                  size: "lg",
                  width: "100%",
                  element: dialog.initialFocus(
                    dialog.close(elementOf(h, "button")),
                  ),
                }),
              ),
            ),
          }),
      );

    const discard = () =>
      question(
        "discard",
        {
          title: "Discard changes?",
          description: "Your changes to the filters haven't been applied.",
          confirm: "Discard changes",
          cancel: "Keep editing",
        },
        (isConfirmed) => SheetMessage.AnsweredDiscard({ isConfirmed }),
      );

    const valueSheet = (open: boolean) => {
      const field = findField(config, draft?.filter.field ?? "");
      const operator = findOperator(field, draft?.filter.operator);
      const fieldLabel = field?.label ?? draft?.filter.field ?? "";
      const title =
        operator !== undefined &&
        field !== undefined &&
        field.operators.length > 1
          ? fieldLabel
          : `${fieldLabel} ${operator?.label ?? draft?.filter.operator ?? ""}`.trim();
      const Override =
        operator && look.components?.[operator.value.type]?.Editor;
      const editor = () => {
        if (draft === null) return null;
        if (operator === undefined)
          return [
            withStyleX(elementOf(h, "div"), [
              styles.scrollContent,
              styles.empty,
            ])
              .attr("role", "status")
              .children(
                Text(h, { type: "supporting", color: "secondary" }).children(
                  "This filter is no longer available",
                ),
              ),
            withStyleX(elementOf(h, "div"), styles.footer).children(
              Button(h, {
                label: "Cancel",
                variant: "secondary",
                size: "lg",
                xstyle: styles.equalAction,
                onPress: SheetMessage.LeftStep({ step: "value" }),
              }),
            ),
          ];
        const props: PowerSearchEditorProps<SheetMessage> = {
          config,
          filter: draft.filter,
          mode: isNew ? "create" : "edit",
          onSave: (filter) => SheetMessage.SavedFilter({ filter }),
          onCancel: () => SheetMessage.LeftStep({ step: "value" }),
          onSearch: (search) => SheetMessage.SearchedValues(search),
          saveButtonLabel:
            look.popoverSaveButtonLabel ?? (isNew ? "Add filter" : "Apply"),
          isReadOnly: isLocked,
          timezoneID: look.timezoneID,
          maxOperatorMenuItems: look.maxOperatorMenuItems,
          openingQuery: draft.openingQuery,
        };
        return Override === undefined
          ? PowerSearchFilterEditor(h, {
              ...props,
              key: String(draft.key),
              presentation: "bottom-sheet",
            })
          : elementOf(h, "div")
              .key(String(draft.key))
              .children(Override(h, props));
      };
      return sheet("value", open, title, (parts) =>
        withStyleX(elementOf(h, "div"), styles.sheet).children(
          withStyleX(elementOf(h, "div"), [
            styles.header,
            styles.headerScrollsToTop,
          ]).children(header(parts, title)),
          editor(),
        ),
      );
    };

    const search = (label: string, placeholder: string) =>
      KitForm.Form(h, {
        onEmit: () => SheetMessage.SubmittedSearch(),
        view: (form) =>
          form.root(h.form).children(
            TextInput(h, {
              label,
              isLabelHidden: true,
              placeholder,
              hasClear: isContentSearch,
              startIcon: "search",
              size: "lg",
              props: { value: model.query, disabled: isLocked },
              element: isContentSearch
                ? h.input
                    .attr("role", "searchbox")
                    .attr("aria-controls", h.id("results"))
                : undefined,
              onUpdate: ({ value }) =>
                SheetMessage.TypedQuery({ query: value }),
            }),
          ),
      });

    const noMatch = (title: string) =>
      elementOf(h, "div")
        .attr("role", "status")
        .children(
          EmptyState(h, {
            title,
            description: "Try a different search.",
            icon: Icon(h, { icon: "search", size: "lg", color: "secondary" }),
            headingLevel: 4,
            isCompact: true,
            xstyle: styles.emptyState,
          }),
        );

    const suggestionRows = () => {
      const found = suggestions(config, model.query, look);
      return elementOf(h, "div")
        .id(h.id("results"))
        .children(
          found.length === 0
            ? noMatch("No results found")
            : List(
                h,
                { hasDividers: true, density: "spacious", edge: "bleed" },
                found.map(({ id, label }) => ({
                  label,
                  isDisabled: isLocked,
                  onPress: SheetMessage.PickedSuggestion({ id }),
                })),
              ).attr("aria-label", "Search results"),
        );
    };

    const fieldRows = () => {
      const fields = matchingFields(config, model.query, look);
      return fields.length === 0
        ? model.query.trim() !== "" && noMatch("No filters match your search")
        : groupsOf(fields).map(([group, members]) =>
            List(
              h,
              {
                key: `group-${group ?? ""}`,
                hasDividers: true,
                density: "spacious",
                edge: "bleed",
                header: Heading(h, { level: 4 }).children(group),
              },
              members.map((field) => ({
                label: field.label,
                isDisabled: isLocked,
                startContent:
                  field.icon !== undefined &&
                  Icon(h, {
                    icon: field.icon,
                    size: "sm",
                    color: "secondary",
                  }),
                endContent: isImmediate(field)
                  ? Icon(h, { icon: PLUS, size: "sm", color: "secondary" })
                  : Icon(h, {
                      icon: "chevronRight",
                      size: "sm",
                      color: "secondary",
                      xstyle: styles.mirror,
                    }),
                onPress: SheetMessage.PickedField({ field: field.key }),
              })),
            ),
          );
    };

    const fieldsSheet = () =>
      sheet(
        "fields",
        step === "fields" || (step === "value" && isNew),
        "Add filter",
        (parts) =>
          listSheet({
            header: [
              header(parts, "Add filter"),
              isContentSearch
                ? search("Search", look.placeholder ?? "Search…")
                : config.fields.length >= SEARCHABLE_FIELD_COUNT &&
                  search("Search filters", "Search filters…"),
            ],
            body: isContentSearch ? suggestionRows() : fieldRows(),
            footer:
              model.isDirect &&
              Button(h, {
                label: "Done",
                variant: "primary",
                width: "100%",
                xstyle: styles.touchAction,
                onPress: SheetMessage.PressedDone(),
              }),
            layers: [
              valueSheet(step === "value" && isNew),
              model.isDirect && discard(),
            ],
          }),
      );

    const filterRows = () =>
      List(
        h,
        { hasDividers: true, density: "spacious", edge: "bleed" },
        rows.map(({ id, filter }) => {
          const { label, value } = describe(h.props, filter);
          const isEditable = !isLocked && filter.isReadOnly !== true;
          const fieldLabel =
            findField(config, filter.field)?.label ?? filter.field;
          return {
            label: elementOf(h, "span")
              .key(String(id))
              .children(
                label,
                value !== undefined && [
                  " ",
                  withStyleX(elementOf(h, "span"), styles.rowValue).children(
                    value,
                  ),
                ],
              ),
            onPress: isEditable ? SheetMessage.PressedRow({ id }) : undefined,
            endContent:
              isEditable &&
              IconButton(h, {
                label: `Remove ${fieldLabel} filter`,
                icon: Icon(h, { icon: "close", size: "sm" }),
                variant: "ghost",
                size: "md",
                xstyle: styles.touchHitArea,
                onPress: SheetMessage.PressedRemove({ id }),
              }).ref(RemoveButton.at(id)),
          };
        }),
      );

    const hasClear =
      look.hasClear !== false &&
      !isLocked &&
      rows.some(({ filter }) => filter.isReadOnly !== true);

    const manageSheet = () =>
      sheet(
        "manage",
        step === "manage" ||
          (step === "fields" && !model.isDirect) ||
          (step === "value" && (!isNew || !model.isDirect)),
        "Filters",
        (parts) =>
          listSheet({
            header: header(
              parts,
              "Filters",
              !isLocked && rows.length > 0 && addButton(false),
            ),
            body:
              rows.length > 0
                ? filterRows()
                : EmptyState(h, {
                    title: isChanged ? "No filters" : "No filters applied",
                    description:
                      "Add a filter to narrow your results and find what you need faster.",
                    headingLevel: 4,
                    icon: Icon(h, {
                      icon: "funnel",
                      size: "lg",
                      color: "secondary",
                    }),
                    xstyle: styles.emptyState,
                    actions: !isLocked && addButton(true),
                  }),
            footer: (rows.length > 0 || isChanged) && [
              hasClear &&
                Button(h, {
                  label: "Clear all",
                  variant: "secondary",
                  size: "lg",
                  xstyle: styles.equalAction,
                  onPress: SheetMessage.PressedClear(),
                }),
              Button(h, {
                label: "Done",
                variant: "primary",
                size: "lg",
                width: hasClear ? undefined : "100%",
                xstyle: hasClear
                  ? styles.equalAction
                  : [styles.soleAction, styles.touchHitArea],
                onPress: SheetMessage.PressedDone(),
              }),
            ],
            layers: [
              VisuallyHidden(h)
                .attr("role", "status")
                .children(model.announcement),
              !model.isDirect && fieldsSheet(),
              !isNew && valueSheet(step === "value"),
              !(model.isDirect && step === "fields") && discard(),
              question(
                "clear",
                {
                  title: "Clear all filters?",
                  description:
                    "This removes all editable filters from this search.",
                  confirm: "Clear filters",
                  cancel: "Keep filters",
                },
                (isConfirmed) => SheetMessage.AnsweredClear({ isConfirmed }),
              ),
            ],
          }),
      );

    const size = look.size ?? "md";
    const hasTokens = filters.length > 0;
    const label = look.label ?? "Search";
    const placeholder = look.placeholder ?? "Search…";
    return withThemeProps(elementOf(h, "div"), "power-search", {}).children(
      TextField(h, {
        id: "power-search",
        look: {
          ...look,
          label,
          isLabelHidden: look.isLabelHidden !== false,
          containerXstyle: look.xstyle,
        },
        props: { disabled: isDisabled, invalid: h.props.isInvalid },
        error: h.props.error,
        label: elementOf(h, "label")
          .id(h.id("label"))
          .attr("for", h.id("trigger")),
        control: ({ member, status, isAttached, describedBy }) => {
          const statusIcon = attachedStatusIcon(h, status, isAttached);
          return withStyleX(elementOf(h, "div"), [
            wrapperStyles.base,
            wrapperStyles.textField,
            triggerStyles.wrapper,
            hasTokens && triggerStyles.wrapperWithTokens,
            triggerSizeStyles[size],
            isDisabled && wrapperStyles.disabled,
            statusBoxStyles(status, isDisabled),
          ])
            .attr("aria-disabled", isDisabled ? "true" : undefined)
            .on("click", SheetMessage.PressedTrigger())
            .children(
              withStyleX(elementOf(h, "div"), triggerStyles.contentSection)
                .id(h.id("content"))
                .children(
                  look.startIcon !== undefined &&
                    withStyleX(elementOf(h, "span"), [
                      hasTokens && triggerStyles.startIconWithTokens,
                    ]).children(
                      Icon(h, {
                        icon: look.startIcon,
                        size: "sm",
                        color: "secondary",
                      }),
                    ),
                  ...filters.map((filter) => {
                    const field = findField(config, filter.field);
                    const operator = findOperator(field, filter.operator);
                    const TokenOverride =
                      operator && look.components?.[operator.value.type]?.Token;
                    return (TokenOverride ?? PowerSearchToken)(h, {
                      filter,
                      field,
                      operator,
                      maxLength: look.maxTokenLength ?? DEFAULT_TOKEN_LENGTH,
                      size,
                      isDisabled,
                      timezoneID: look.timezoneID,
                      now: Option.getOrUndefined(now),
                    });
                  }),
                  withStyleX(member(elementOf(h, "button")), [
                    triggerStyles.trigger,
                    hasTokens && triggerStyles.triggerWithTokens,
                  ])
                    .ref(Trigger)
                    .id(h.id("trigger"))
                    .attrs({
                      type: "button",
                      autofocus: look.hasAutoFocus === true ? "" : undefined,
                      "aria-disabled": isDisabled ? "true" : undefined,
                      "aria-haspopup": "dialog",
                      "aria-expanded": step === "closed" ? "false" : "true",
                      "aria-labelledby": `${h.id("label")} ${h.id("content")}`,
                      "aria-describedby": describedBy,
                    })
                    .children(
                      !hasTokens &&
                        withStyleX(
                          elementOf(h, "span"),
                          triggerStyles.placeholder,
                        ).children(placeholder),
                    ),
                ),
              (look.resultCount !== undefined ||
                h.props.hasEndContent ||
                statusIcon !== false) &&
                withStyleX(elementOf(h, "div"), triggerStyles.endSection)
                  .on("click", () => undefined)
                  .children(
                    look.resultCount !== undefined &&
                      resultCount(h, look.resultCount),
                    h.slots.endContent,
                    statusIcon,
                  ),
            );
        },
      }),
      model.isDirect && fieldsSheet(),
      manageSheet(),
    );
  },
});

/** A filter's text in the sheets, which have room for all of it. */
const describe = (
  {
    config,
    look,
    now,
  }: {
    readonly config: PowerSearchConfig;
    readonly look: PowerSearchHeldLook;
    readonly now: Option.Option<DateTime.Utc>;
  },
  filter: PowerSearchFilter,
) => {
  const field = findField(config, filter.field);
  const operator = findOperator(field, filter.operator);
  const { value } = filterTextOf(filter, field, operator, {
    maxLength: Number.MAX_SAFE_INTEGER,
    timezoneID: look.timezoneID,
    now,
  });
  const label =
    `${field?.label ?? filter.field} ${operator?.label ?? filter.operator}`.trim();
  return {
    label,
    value,
    full: value === undefined ? label : `${label} ${value}`,
  };
};

export interface PowerSearchSheetOptions<M> {
  readonly config: PowerSearchConfig;
  readonly filters: readonly PowerSearchFilter[];
  readonly isDisabled: boolean;
  readonly isReadOnly: boolean;
  readonly isInvalid: boolean;
  readonly error: string | undefined;
  readonly look: PowerSearchHeldLook;
  /** The present, as `PowerSearchToken`'s. */
  readonly now: DateTime.Utc | undefined;
  readonly endContent: View.Input<M>;
  readonly onChange: (change: FilterChange) => M;
  readonly onType: (text: string) => M;
  readonly onSearch: (search: PowerSearchQuery) => M;
  readonly onToggle: (isOpen: boolean) => M;
}

export const PowerSearchSheet = <M>(
  h: Html.H<M>,
  options: PowerSearchSheetOptions<M>,
) => {
  const { endContent, now, onChange, onType, onSearch, onToggle, ...props } =
    options;
  return HeldSheet(h, {
    key: "sheet",
    props: {
      ...props,
      now: Option.fromUndefinedOr(now),
      hasEndContent: isRenderable(endContent),
    },
    slots: { endContent },
    onEmit: {
      Changed: ({ filters, changeType, index }) =>
        onChange({ filters, changeType, index }),
      Typed: ({ text }) => onType(text),
      Searched: ({ field, operator, query }) =>
        onSearch({ field, operator, query }),
      Toggled: ({ isOpen }) => onToggle(isOpen),
    },
  });
};
