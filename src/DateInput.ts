// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `DateInput`, its pointer field ported from Astryx 0.7.23
 * `DateInput/DateInput.tsx` and drawn on the kit's `DatePicker`: the typed
 * field, the calendar button before it, and the calendar in a popover below
 * the field, drawn by `Calendar.ts`. The field around it, its label,
 * description and message box, is `field.ts`'s.
 *
 * The behavior props, `key`, `props`, `onEmit` and `error`, are the kit's,
 * as `effect/ui/kit/DatePicker` and `effect/ui/kit/Field` document them:
 * the value, `today`, `min`, `max`, the first day of the week, `months`,
 * `disabled`, `readOnly`, `name`, `required` and `invalid`. The caller holds
 * the value and handles `Picked`, for a typed date, a day pressed and the
 * clear button. The field holds whether the popover shows and its month,
 * which opens on the value's month, or today's.
 *
 * The input is the kit's `DateField`, which shows and reads the locale's
 * numeric date, such as 6/18/2025, where Astryx shows `format`'s, by default
 * June 18, 2025, and reads many spellings.
 *
 * A typed date out of `min` and `max`, or refused by `dateConstraints`, and
 * text that reads as no date, change no value. Enter or blur keeps the text and
 * shows the field as invalid with Astryx's message, in place of `status` and
 * `error`, as Astryx's `entryErrorBehavior: 'blur-or-enter'` does. Any edit
 * takes the error away, where Astryx's waits for one that makes a date or
 * empties the text. When the app's limits come to allow refused text, it stays
 * without its error, and the next Enter in the box, or leaving it, commits it.
 *
 * In a form, Enter commits a typed date and the next Enter submits, as
 * Astryx's. Enter on text it can't read never submits, where Astryx's second
 * Enter does. While the field shows a refused date, the browser submits no
 * form with it, where Astryx's posts the refused text from a submit button. A
 * form with `novalidate`, such as the kit's `Form`, does as Astryx's: a submit
 * button still submits, and the app holds the last value the field took. An
 * app holds that submit while `onEntryErrorChange` last gave an error.
 *
 * While `disabled` or `readOnly`, the field shows its value, which it posts only
 * while `readOnly`. Refused text comes back after, unless the value changed.
 *
 * While `isLoading`, the field keeps its text and focus and takes no edits: the
 * input is read-only, the calendar stays shut, and Enter submits nothing, as
 * Astryx's, unless the field is `readOnly` too. Text typed before still commits
 * on blur, and refused text can still be fixed: the input takes keys until that
 * edit is committed or left.
 *
 * Left out: a click or ArrowDown in the input opening the popover, where the
 * kit opens it from the button alone; the popover's hidden close button; the
 * bottom sheet and the native picker under a finger; calendar systems other
 * than Gregorian; `statusVariant: 'tooltip'`, which hides the status message
 * behind hover and focus; use `attached` or `detached` (#146).
 */

import { layerTextReset } from "@astryxdesign/core/Layer/layerTextReset.stylex";
import { overlayPaddingReset } from "@astryxdesign/core/Layout/padding.stylex";
import { colorVars, radiusVars } from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import * as stylex from "@stylexjs/stylex";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Struct from "effect/Struct";
import * as Command from "effect/ui/Command";
import type * as Component from "effect/ui/Component";
import * as Html from "effect/ui/html/Html";
import * as HtmlCommand from "effect/ui/html/HtmlCommand";
import * as KitDateField from "effect/ui/kit/DateField";
import * as KitDatePicker from "effect/ui/kit/DatePicker";
import type * as Renderer from "effect/ui/Renderer";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import { Button } from "./Button.ts";
import {
  type CalendarLookProps,
  type CalendarOpening,
  type CalendarState,
  DateConstraints,
  drawCalendar,
  refusalOf,
  singleState,
  unavailableDays,
} from "./Calendar.ts";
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
import { Icon } from "./Icon.ts";
import type { InputGroupMember } from "./inputGroupMember.ts";
import {
  elementOf,
  LAYER_GUTTER,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { HoldPopupLayer } from "./listField.ts";
import { LOCALE } from "./locale.ts";
import {
  POPOVER_ENTRANCE,
  popoverPositionerStyles,
  popoverStyles,
} from "./Popover.ts";
import { hasSameLimits, reportEntryError } from "./reportEntryError.ts";
import { Spinner } from "./Spinner.ts";
import { surfaceEdgeStyles } from "./surfaceEdge.ts";
import { inputRowSizeStyles, textInputStyles } from "./TextInput.ts";
import { visuallyHiddenStyles } from "./VisuallyHidden.ts";

export type DateInputSize = "sm" | "md" | "lg";
export type DateInputStatusType = FieldStatusType;
export type DateInputLookStatusType = FieldLookStatusType;
export type DateInputStatusVariant = FieldStatusVariant;

// Copied from Astryx 0.7.23 `DateInput/DateInput.tsx`.
const styles = stylex.create({
  iconButton: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: 0,
    margin: 0,
    borderWidth: 0,
    borderStyle: "none",
    backgroundColor: "transparent",
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    borderRadius: radiusVars["--radius-element"],
  },
  iconButtonDisabled: {
    cursor: "default",
  },
  inputInvalid: {
    color: colorVars["--color-text-secondary"],
  },
  minWidth: {
    minWidth: 180,
  },
});

// Copied from Astryx 0.7.23 `Field/InputClearButton.tsx`, without its
// pointer-only hit area.
const clearStyles = stylex.create({
  button: {
    height: "20px",
    flexShrink: 0,
  },
});

const {
  open: _open,
  month: _month,
  locale: _locale,
  unavailable: _unavailable,
  ...pickerFields
} = KitDatePicker.DatePickerProps.fields;

/**
 * The kit's `DatePickerProps` without `open`, `month`, `locale` and
 * `unavailable`, which `dateConstraints` gives.
 */
export const DateInputProps = Schema.Struct(pickerFields);
export type DateInputProps = typeof DateInputProps.Type;

/** What the field emits: the kit's `Picked`, a null date when cleared. */
export const DateInputEvents = UiSchema.TaggedEnum({
  Picked: { date: Schema.NullOr(Schema.DateTimeUtc) },
});

export const RefusedDate = Schema.Struct({
  text: Schema.String,
  date: Schema.NullOr(Schema.DateTimeUtc),
});

/**
 * Text a date box shows that isn't the app's value, and the day it names, if
 * any. `kind` says why:
 *
 * - `unreadable`: it names no day
 * - `outOfRange`: a day before `min` or after `max`
 * - `unavailable`: a day `dateConstraints` refuses
 * - `uncommitted`: a day the limits refused until the app changed them. It
 *   shows no error, and the next Enter in the box, or leaving it, commits it
 */
export const DateEntryError = Schema.Struct({
  kind: Schema.Literals([
    "unreadable",
    "outOfRange",
    "unavailable",
    "uncommitted",
  ]),
  ...RefusedDate.fields,
});
export type DateEntryError = typeof DateEntryError.Type;

const HeldDateInputEvents = UiSchema.TaggedEnum({
  Picked: { date: Schema.NullOr(Schema.DateTimeUtc) },
  ChangedEntryError: { error: Schema.NullOr(DateEntryError) },
});

const DateInputMessage = UiSchema.TaggedEnum({
  PickedDateInput: { date: Schema.NullOr(Schema.DateTimeUtc) },
  RequestedOpenDateInput: {},
  SettledMonthDateInput: {},
  RequestedCloseDateInput: {},
  FocusedDayDateInput: {},
  EditedDateInput: {},
  RefusedDateInput: RefusedDate.fields,
  RetriedDateInput: {},
  ChangedLimitsDateInput: {},
  DrewPropsDateInput: {},
  ReplacedValueDateInput: {},
  RequestedMonthDateInput: { month: Schema.DateTimeUtc },
  PressedClearDateInput: {},
  ClickedClearDateInput: {},
  ClearedDateInput: {},
});

/**
 * The month the popover opens on: the value's, else today's clamped into
 * `min` and `max`, as Astryx's calendar opens.
 */
export const monthOf = (
  props: Pick<DateInputProps, "value" | "today" | "min" | "max">,
) => {
  const today = DateTime.toUtc(props.today);
  const clamped =
    props.min !== undefined && DateTime.isLessThan(today, props.min)
      ? props.min
      : props.max !== undefined && DateTime.isGreaterThan(today, props.max)
        ? props.max
        : today;
  return DateTime.startOf(DateTime.toUtc(props.value ?? clamped), "month");
};

/**
 * Moves focus to `target` as the clear button is pressed: the button leaves
 * with the value, and its focus would fall to the page.
 */
export const focusOnClear = <N extends HTMLElement>(target: Renderer.Ref<N>) =>
  HtmlCommand.Focus.make({
    ref: target,
    options: { preventScroll: true },
  }).pipe(Command.asNoop);

/**
 * Takes focus from the text box as the clear button is clicked, so the kit
 * commits its typed text, or drops it, before the field empties. The kit has
 * no message to drop it.
 */
export const SettleText = Command.make("DateInput.SettleText", {}, () =>
  Effect.sync(() => {
    const focused = document.activeElement;
    if (focused instanceof HTMLInputElement) focused.blur();
  }),
);

export const tabbableWithText = (inputValue: string) => ({
  type: "button" as const,
  tabindex: inputValue === "" ? "-1" : undefined,
});

type DateLimits = Pick<DateInputProps, "min" | "max"> &
  Pick<CalendarLookProps, "dateConstraints">;

const NUMERIC_DATE = new Intl.DateTimeFormat(LOCALE, {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: "UTC",
});
const numericDate = (date: DateTime.DateTime) =>
  NUMERIC_DATE.format(DateTime.toDate(DateTime.removeTime(date)));

const storedText = (value: DateTime.DateTime | null) =>
  value === null ? "" : numericDate(value);

export const isLocked = (
  props: Pick<DateInputProps, "disabled" | "readOnly">,
) => props.disabled === true || props.readOnly === true;

export interface Refusal<E> {
  readonly error: E;
  readonly message: string;
}

export const refusedEntry = (
  props: DateLimits & Pick<DateInputProps, "disabled" | "readOnly">,
  refused: typeof RefusedDate.Type | null,
): Refusal<DateEntryError> | undefined => {
  if (refused === null || isLocked(props)) return undefined;
  const refusal = (kind: DateEntryError["kind"], message: string) => ({
    error: { kind, ...refused },
    message,
  });
  if (refused.date === null) {
    return refusal("unreadable", "Invalid date");
  }
  const reason = refusalOf(props, props, refused.date);
  if (reason === undefined) {
    return refusal("uncommitted", "Press Enter to set this date");
  }
  if (reason === "unavailable") {
    return refusal("unavailable", "Enter an available date");
  }
  const message = () => {
    const { min, max } = props;
    if (min === undefined) {
      return max === undefined
        ? "Enter an available date"
        : `Enter a date on or before ${numericDate(max)}`;
    }
    return max === undefined
      ? `Enter a date on or after ${numericDate(min)}`
      : `Enter a date from ${numericDate(min)} to ${numericDate(max)}`;
  };
  return refusal("outOfRange", message());
};

export const shownMessage = (
  refused: Refusal<{ readonly kind: string }> | undefined,
) => (refused?.error.kind === "uncommitted" ? undefined : refused?.message);

export const TypedText = Schema.Struct({
  text: Schema.String,
  beganWhileLoading: Schema.Boolean,
});
type TypedText = typeof TypedText.Type;

export const typedText = (
  text: string,
  typed: TypedText | null,
  isLoading: boolean | undefined,
): TypedText => ({
  text,
  beganWhileLoading: isLoading === true || typed?.beganWhileLoading === true,
});

export const boxState = (
  props: Pick<DateInputProps, "disabled" | "readOnly"> & {
    readonly isLoading?: boolean | undefined;
  },
  {
    isRefused,
    typed,
  }: { readonly isRefused: boolean; readonly typed: TypedText | null },
): "locked" | "waiting" | "editable" =>
  isLocked(props)
    ? "locked"
    : props.isLoading === true &&
        !isRefused &&
        typed?.beganWhileLoading !== true
      ? "waiting"
      : "editable";
type BoxState = ReturnType<typeof boxState>;

const DateEntryMessage = UiSchema.TaggedEnum({
  EditedDateEntry: { typed: TypedText },
  CommittedDateEntry: { date: Schema.NullOr(Schema.DateTimeUtc) },
  HeldEnterDateEntry: { isPlain: Schema.Boolean },
  BlurredDateEntry: { isPending: Schema.Boolean },
});
const DateEntryEvents = UiSchema.TaggedEnum({
  Edited: {},
  Refused: RefusedDate.fields,
  Retried: {},
});

/**
 * Tells of typed text the field refuses: a date outside the limits, or no date
 * at all. The kit's `DatePicker` drops both without an event, so a `DateField`
 * of this component's own, which has no limits, reads the same input. Its
 * value is always null, so it commits every date it reads, and text that is
 * still uncommitted on Enter or blur reads as none. Its part, `reader`, goes
 * on the input before the picker's.
 *
 * It goes around the picker: an element's handlers run from the deepest
 * component out, and the picker's `DateField` must take a key before anything
 * draws the input again, or the old date and its selection come back.
 */
export const DateEntry = Html.component({
  name: "AstryxDateEntry",
  props: Schema.Struct({
    ...Struct.pick(pickerFields, [
      "value",
      "min",
      "max",
      "disabled",
      "readOnly",
    ]),
    dateConstraints: Schema.optional(DateConstraints),
    isRefused: Schema.Boolean,
    isLoading: Schema.optional(Schema.Boolean),
  }),
  model: Schema.Struct({
    typed: Schema.NullOr(TypedText),
    // The kit's fields keep text they can't read on Enter and take no request
    // to drop it, so the port hides it once refused, until the next edit.
    dropped: Schema.NullOr(Schema.String),
  }),
  message: DateEntryMessage,
  events: DateEntryEvents,
  restore: false,
}).make({
  init: () => ({ typed: null, dropped: null }),
  update: {
    EditedDateEntry: ($, { typed }) =>
      $.evolve({ typed: () => typed, dropped: null }).emit(
        DateEntryEvents.Edited(),
      ),
    CommittedDateEntry: ($, { date }) => {
      const settled = $.evolve({ typed: null });
      return date === null ||
        isSameValue(date, $.props.value) ||
        refusalOf($.props, $.props, date) === undefined
        ? settled
        : settled.emit(
            DateEntryEvents.Refused({ text: $.model.typed?.text ?? "", date }),
          );
    },
    HeldEnterDateEntry: ($, { isPlain }) => {
      const text = $.model.typed?.text;
      if (!isPlain) return $.model;
      if ($.props.isRefused) return $.emit(DateEntryEvents.Retried());
      if (text === undefined) return $.model;
      const settled = $.evolve({ typed: null, dropped: text });
      return text.trim() === ""
        ? settled
        : settled.emit(DateEntryEvents.Refused({ text, date: null }));
    },
    BlurredDateEntry: ($, { isPending }) => {
      const text = $.model.typed?.text ?? "";
      const settled = $.evolve({ typed: null, dropped: null });
      if ($.props.isRefused) return settled.emit(DateEntryEvents.Retried());
      return isPending && !isLocked($.props) && text.trim() !== ""
        ? settled.emit(DateEntryEvents.Refused({ text, date: null }))
        : settled;
    },
  },
  parts: (p, model) =>
    p.child(KitDateField.DateField, {
      props: {
        ...Struct.pick(p.props, ["disabled", "readOnly"]),
        value: null,
        locale: LOCALE,
      },
      onEmit: {
        Committed: ({ date }) => DateEntryMessage.CommittedDateEntry({ date }),
      },
      parts: (field) => {
        const { isRefused } = p.props;
        const isTyped = field.inputValue === model.typed?.text;
        const typed = isTyped ? model.typed : null;
        const box = boxState(p.props, { isRefused, typed });
        const isPending =
          box !== "locked" &&
          isTyped &&
          field.inputValue !== storedText(p.props.value);
        return {
          box,
          dropped: model.dropped,
          reader: p.part(field.input, (b) =>
            b
              .on("input", ({ value }) =>
                DateEntryMessage.EditedDateEntry({
                  typed: typedText(value, typed, p.props.isLoading),
                }),
              )
              .on(
                "keydown",
                ({ key, composing, shift, ctrl, alt, meta }) =>
                  key === "Enter" &&
                  !composing &&
                  box !== "locked" &&
                  (isPending || isRefused || p.props.isLoading === true)
                    ? DateEntryMessage.HeldEnterDateEntry({
                        isPlain:
                          (isPending || isRefused) &&
                          !(shift || ctrl || alt || meta),
                      })
                    : undefined,
                { preventDefault: true },
              )
              .on("blur", () =>
                DateEntryMessage.BlurredDateEntry({ isPending }),
              ),
          ),
        };
      },
    }),
});

type RefusedText = Refusal<{ readonly text: string }>;

export const dateText = (
  picker: {
    readonly value: DateTime.DateTime | null;
    readonly inputValue: string;
  },
  dropped: string | null,
  refused: RefusedText | undefined,
  { readOnly }: Pick<DateInputProps, "readOnly">,
) => {
  const stored = storedText(picker.value);
  if (readOnly === true) return stored;
  return picker.inputValue === stored || picker.inputValue === dropped
    ? (refused?.error.text ?? stored)
    : picker.inputValue;
};

/**
 * The attributes of the input of a refused date. No text matches its
 * `pattern`, so the browser submits no form with it, and may show the message.
 * Where a form skips the browser's checks, the text posts as `name`, as
 * Astryx's.
 */
export const refusedAttrs = (refused: RefusedText, name?: string) => ({
  name,
  pattern: "(?!)",
  title: refused.message,
});

export const boxAttrs = (box: BoxState) =>
  box === "waiting" ? { readonly: "", "aria-disabled": "true" as const } : {};

export const constraintsWhileLoading = (
  isLoading: boolean | undefined,
  dateConstraints: DateLimits["dateConstraints"],
): DateLimits["dateConstraints"] =>
  isLoading === true ? NO_DAY : dateConstraints;
const NO_DAY = [() => false];

/** The scheduler runs lower priorities first, and queues work at 0. */
const AFTER_QUEUED_WORK = 1;

/**
 * Lets the kit's `Calendar` take the month of a value that just changed, which
 * it does from a Subscription. A popup that focused its day before that would
 * lose the day, and its focus, to the page.
 */
export const SettleMonth = Command.make("DateInput.SettleMonth", {}, () =>
  Effect.yieldNowWith(AFTER_QUEUED_WORK),
);

/** Whether two values are the same day, or both none. */
export const isSameValue = (
  a: DateTime.DateTime | null,
  b: DateTime.DateTime | null,
) =>
  a === null || b === null
    ? a === b
    : DateTime.Equivalence(DateTime.removeTime(a), DateTime.removeTime(b));

const DateBox = Html.ref("AstryxDateInput", "input");

const HeldProps = Schema.Struct({
  ...pickerFields,
  dateConstraints: Schema.optional(DateConstraints),
  isLoading: Schema.optional(Schema.Boolean),
});
const HeldModel = Schema.Struct({
  open: Schema.Boolean,
  isOpening: Schema.Boolean,
  month: Schema.DateTimeUtc,
  refused: Schema.NullOr(RefusedDate),
  reportedError: Schema.NullOr(DateEntryError),
});

const reportError = reportEntryError<
  typeof HeldModel.Type,
  typeof DateInputMessage.Type,
  typeof HeldDateInputEvents.Type,
  typeof HeldProps.Type,
  DateEntryError
>({
  errorOf: ({ refused }, props) => refusedEntry(props, refused)?.error ?? null,
  changed: (error) => HeldDateInputEvents.ChangedEntryError({ error }),
  drew: DateInputMessage.DrewPropsDateInput(),
});

const pickDate = (
  $: Component.Update<
    typeof HeldModel.Type,
    typeof DateInputMessage.Type,
    typeof HeldDateInputEvents.Type,
    typeof HeldProps.Type
  >,
  date: DateTime.Utc | null,
) =>
  reportError.now(
    $.evolve({ refused: null }).emit(HeldDateInputEvents.Picked({ date })),
    $.props,
  );

/**
 * The kit's `DatePicker` with `open` and its month in its Model. It grants
 * each request and passes `Picked` on. Its parts are the kit's, `anchor`,
 * the id the popover lines up with, `clear`, the clear button, `entry`, from
 * `DateEntry`, `refused`, the refused text and its message, and `opening`,
 * for `drawCalendar`.
 */
const HeldDateInput = Html.component({
  name: "AstryxDateInput",
  props: HeldProps,
  model: HeldModel,
  message: DateInputMessage,
  events: HeldDateInputEvents,
  restore: false,
}).make({
  init: ({ props }) => ({
    open: false,
    isOpening: false,
    month: monthOf(props),
    refused: null,
    reportedError: null,
  }),
  update: {
    PickedDateInput: ($, { date }) =>
      date !== null && refusalOf($.props, $.props, date) !== undefined
        ? $.model
        : pickDate($, date),
    EditedDateInput: ($) =>
      reportError.now($.evolve({ refused: null }), $.props),
    RefusedDateInput: ($, { text, date }) =>
      reportError.now($.evolve({ refused: () => ({ text, date }) }), $.props),
    RetriedDateInput: ($) => {
      const refused = refusedEntry($.props, $.model.refused);
      return refused?.error.kind === "uncommitted"
        ? pickDate($, refused.error.date)
        : $.model;
    },
    ChangedLimitsDateInput: ($) => reportError.afterDraw($, $.props),
    DrewPropsDateInput: ($) => reportError.now($, $.props),
    ReplacedValueDateInput: ($) =>
      reportError.afterDraw($.evolve({ refused: null }), $.props),
    RequestedOpenDateInput: ($) =>
      $.run(
        SettleMonth.make().pipe(
          Command.as(DateInputMessage.SettledMonthDateInput()),
        ),
      ),
    SettledMonthDateInput: ($) =>
      $.props.disabled === true || $.props.isLoading === true
        ? $.model
        : $.evolve({ open: true, isOpening: true, month: monthOf($.props) }),
    RequestedCloseDateInput: ($) => $.evolve({ open: false }),
    FocusedDayDateInput: ($) =>
      $.model.isOpening ? $.evolve({ isOpening: false }) : $.model,
    RequestedMonthDateInput: ($, { month }) => $.evolve({ month }),
    PressedClearDateInput: ($) => $.model,
    ClickedClearDateInput: ($) =>
      $.run(
        SettleText.make().pipe(Command.as(DateInputMessage.ClearedDateInput())),
      ),
    ClearedDateInput: ($) => pickDate($, null).run(focusOnClear(DateBox)),
  },
  onPropsChange: (props, previous) =>
    isSameValue(props.value, previous.value)
      ? hasSameLimits(props, previous)
        ? undefined
        : DateInputMessage.ChangedLimitsDateInput()
      : DateInputMessage.ReplacedValueDateInput(),
  parts: (p, model) => {
    const anchor = p.id("anchor");
    const { dateConstraints, isLoading, ...props } = p.props;
    const refused = refusedEntry(p.props, model.refused);
    // If the month changed as the popup opens, the kit's `Calendar` would lose
    // the day it focused.
    const shown = {
      ...props,
      month: model.open ? model.month : monthOf(props),
    };
    return p.child(DateEntry, {
      props: {
        ...Struct.pick(props, ["value", "min", "max", "disabled", "readOnly"]),
        dateConstraints,
        isRefused: refused !== undefined,
        isLoading,
      },
      onEmit: {
        Edited: () => DateInputMessage.EditedDateInput(),
        Refused: ({ text, date }) =>
          DateInputMessage.RefusedDateInput({ text, date }),
        Retried: () => DateInputMessage.RetriedDateInput(),
      },
      parts: (entry) =>
        p.child(KitDatePicker.DatePicker, {
          props: {
            collisionPadding: LAYER_GUTTER,
            ...shown,
            name: refused === undefined ? props.name : undefined,
            open: model.open,
            locale: LOCALE,
            firstDayOfWeek: props.firstDayOfWeek ?? 0,
            unavailable: unavailableDays(shown, singleState(shown), {
              dateConstraints: constraintsWhileLoading(
                isLoading,
                dateConstraints,
              ),
            }),
            anchor,
          },
          onEmit: {
            Picked: ({ date }) => DateInputMessage.PickedDateInput({ date }),
            RequestedOpen: () => DateInputMessage.RequestedOpenDateInput(),
            RequestedClose: () => DateInputMessage.RequestedCloseDateInput(),
            RequestedMonth: ({ month }) =>
              DateInputMessage.RequestedMonthDateInput({ month }),
          },
          parts: (picker) => ({
            ...picker,
            input: p.part(picker.input, (b) =>
              b
                .ref(DateBox)
                .value(dateText(picker, entry.dropped, refused, props))
                .attrs(
                  refused === undefined
                    ? boxAttrs(entry.box)
                    : refusedAttrs(refused, props.name),
                ),
            ),
            entry,
            refused,
            anchor,
            opening: {
              isOpening: model.isOpening,
              grid: p.part("table", (b) =>
                b.on("focusin", () => DateInputMessage.FocusedDayDateInput()),
              ),
            },
            clear: p.part("button", (b) =>
              b
                .attrs(tabbableWithText(picker.inputValue))
                .on(
                  "mousedown",
                  () => DateInputMessage.PressedClearDateInput(),
                  { preventDefault: true },
                )
                .on("click", () => DateInputMessage.ClickedClearDateInput()),
            ),
          }),
        }),
    });
  },
});

/** Astryx's props that the field takes, with its names and values. */
export interface DateInputLookProps<M = never>
  extends
    FieldLookProps,
    Omit<
      CalendarLookProps,
      "xstyle" | "hasOutsideDays" | "hasWeekNumbers" | "hasVariableRowCount"
    > {
  /** `md` by default. */
  readonly size?: DateInputSize | undefined;
  /** The input's text while it is empty; "Select a date" by default. */
  readonly placeholder?: string | undefined;
  /** The button that clears a value. */
  readonly hasClear?: boolean | undefined;
  /** A spinner in the field, which keeps focus and takes no edits. */
  readonly isLoading?: boolean | undefined;
  /**
   * The message for each change of the refused text the field shows, with null
   * once there is none. While it isn't null, the app's value isn't what the
   * user sees, so an app that submits from a form with `novalidate`, such as
   * the kit's `Form`, keeps it and holds the submit. An edit sends it at once,
   * and a change of `min`, `max`, `dateConstraints`, `readOnly` or `disabled` once
   * the field has drawn it. A field that leaves the page sends nothing.
   */
  readonly onEntryErrorChange?:
    | ((error: DateEntryError | null) => M | undefined)
    | undefined;
}

export interface DateInputOptions<M> extends DateInputLookProps<M> {
  /** Names the instance under its parent; two fields there each need one. */
  readonly key?: string | undefined;
  /** The kit's props, `open`, `month` and `locale` aside, and `Field`'s `invalid`. */
  readonly props: DateInputProps & { readonly invalid?: boolean | undefined };
  /** The kit's `Picked`. */
  readonly onEmit?: View.Child.Options<
    DateInputProps,
    typeof DateInputEvents.Type,
    M
  >["onEmit"];
  /** The kit's error part while `props.invalid`; "Invalid value", hidden, when left out. */
  readonly error?: string | undefined;
  /**
   * The `InputGroup` the field sits in, which its members callback hands
   * over. The group then draws the label, description and message, and the
   * field draws only its bordered box and popover, joined to its neighbours.
   */
  readonly inputGroup?: InputGroupMember | undefined;
}

export const DateInputOmittedProps = {
  value: { rule: "kit-owns-it", reason: "The kit's `props.value`." },
  onChange: { rule: "kit-owns-it", reason: "The kit's `Picked`." },
  changeAction: {
    rule: "react-runtime",
    reason:
      "A React transition after `onChange`; the caller's `update` runs it.",
  },
  isDisabled: {
    rule: "kit-owns-it",
    reason: "The kit's and `Field`'s `props.disabled`.",
  },
  min: { rule: "kit-owns-it", reason: "The kit's `props.min`." },
  max: { rule: "kit-owns-it", reason: "The kit's `props.max`." },
  numberOfMonths: { rule: "kit-owns-it", reason: "The kit's `props.months`." },
  weekStartsOn: {
    rule: "kit-owns-it",
    reason:
      "The kit's `props.firstDayOfWeek`, Sunday unless it says otherwise.",
  },
  format: {
    rule: "kit-owns-it",
    reason: "The kit's `DateField` shows the locale's numeric date.",
  },
  entryErrorBehavior: {
    rule: "kit-owns-it",
    reason:
      "The kit's `DateField` commits on Enter or blur, so an error shows then.",
  },
  calendar: {
    rule: "out-of-scope",
    reason: "The port draws Gregorian months only.",
  },
  presentation: {
    rule: "out-of-scope",
    reason:
      "The bottom sheet and the native picker under a finger; the popover is the one presentation.",
  },
  nativePicker: {
    rule: "out-of-scope",
    reason: "Deprecated for `presentation`.",
  },
  disabledMessage: {
    rule: "out-of-scope",
    reason: "A tooltip on the field, which no caller in the app shows.",
  },
  labelTooltip: {
    rule: "out-of-scope",
    reason: "A tooltip beside the label, which no caller in the app shows.",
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

/** Astryx's clear button: a small ghost button with the `close` glyph. */
export const clearButton = <M>(
  h: Html.H<M>,
  label: string,
  element: Parameters<typeof Button<M>>[1]["element"] & object,
) =>
  Button(h, {
    label,
    variant: "ghost",
    size: "sm",
    isIconOnly: true,
    icon: withThemeProps(
      Icon(h, { icon: "close", color: "secondary", size: "sm" }),
      "input-clear-icon",
      {},
    ),
    element: withThemeProps(element, "input-clear-button", {}),
    xstyle: clearStyles.button,
  });

/** The kit's `DatePicker` parts, which the date box and popover draw. */
export type DatePickerParts<M> = Parameters<
  NonNullable<Parameters<typeof KitDatePicker.DatePicker<M>>[1]["view"]>
>[0];

/**
 * Astryx's date box: the calendar button, the typed date and what follows
 * it, in the bordered box the popover lines up with, `anchor`.
 */
export const dateSegment = <M>(
  h: Html.H<M>,
  options: {
    readonly picker: DatePickerParts<M>;
    readonly anchor: string;
    readonly input: View.Input<M>;
    readonly trailing: readonly (View.Input<M> | false)[];
    readonly isOff: boolean;
    readonly theme: {
      readonly segment: string;
      readonly toggleIcon: string;
      readonly props: Readonly<Record<string, string | undefined>>;
    };
    readonly xstyle: stylex.StyleXArray<unknown>;
  },
) => {
  const { picker, isOff, theme } = options;
  return withStyleX(
    withThemeProps(elementOf(h, "div"), theme.segment, theme.props),
    options.xstyle,
  )
    .attr("id", options.anchor)
    .children(
      withStyleX(picker.trigger(elementOf(h, "button")), [
        focusOutlineStyles.focusVisible,
        styles.iconButton,
        isOff && styles.iconButtonDisabled,
      ])
        .attr("aria-label", picker.open ? "Close calendar" : "Open calendar")
        .attr("aria-disabled", isOff && !picker.disabled ? "true" : undefined)
        .children(
          withThemeProps(
            Icon(h, { icon: "calendar", size: "sm", color: "secondary" }),
            theme.toggleIcon,
            { state: picker.open ? "expanded" : "collapsed" },
          ),
        ),
      options.input,
      ...options.trailing,
    );
};

/**
 * Astryx's date popover: the calendar in a popover on the date box. It stays
 * mounted while closed, so a day that has focus as the popover closes hands
 * it back to the button.
 */
export const datePopover = <M>(
  h: Html.H<M>,
  picker: DatePickerParts<M>,
  state: CalendarState,
  look: Pick<CalendarLookProps, "dateConstraints">,
  opening: CalendarOpening<M>,
) => {
  const positioner = withStyleX(elementOf(h, "div"), [
    layerTextReset.reset,
    overlayPaddingReset.reset,
    // Astryx's date popover sits on the field, with no gap.
    popoverPositionerStyles.base,
  ]);
  return picker
    .positioner(picker.open ? positioner.onMount(HoldPopupLayer()) : positioner)
    .children(
      withStyleX(
        withThemeProps(picker.popup(elementOf(h, "div")), "popover", {}),
        [
          surfaceEdgeStyles.edgeWithFocusRing,
          popoverStyles.contentWrapper,
          popoverStyles.surface,
          POPOVER_ENTRANCE[picker.side],
        ],
      )
        .attr("aria-label", "Choose date")
        .children(drawCalendar(h, picker, state, look, opening)),
    );
};

/** The spinner and the attached status icon at the end of a field's box. */
export const fieldEnd = <M>(
  h: Html.H<M>,
  options: {
    readonly isLoading: boolean;
    readonly status: FieldStatusType | undefined;
    readonly isAttached: boolean;
  },
) => [
  options.isLoading && Spinner(h, { size: "sm" }).attr("aria-hidden", "true"),
  options.status !== undefined &&
    options.isAttached &&
    withThemeProps(
      Icon(h, { icon: options.status, size: "md", color: options.status }),
      "input-status-icon",
      { size: "md", status: options.status },
    ),
];

/**
 * A labelled date field with Astryx's look, over the kit's `DatePicker`:
 * the label, the description when there is one, the bordered box with the
 * calendar button and the typed date, the message box, and the calendar in
 * a popover. The field keeps whether its popover shows, so a view that draws
 * several gives each a `key`.
 */
export const DateInput = <M>(h: Html.H<M>, options: DateInputOptions<M>) => {
  const group = options.inputGroup;
  const size = options.size ?? group?.size ?? "md";
  const { invalid, ...props } = options.props;
  const isLoading = options.isLoading === true;
  const { isRequired } = resolveOptionality(options);
  return HeldDateInput(h, {
    key: options.key,
    props: {
      ...props,
      disabled: props.disabled === true || group?.isDisabled === true,
      isLoading,
      required: props.required ?? isRequired,
      dateConstraints: options.dateConstraints,
    },
    onEmit: {
      Picked: (event) =>
        typeof options.onEmit === "function"
          ? options.onEmit(event)
          : options.onEmit?.Picked(event),
      ChangedEntryError: ({ error }) => options.onEntryErrorChange?.(error),
    },
    view: (picker) => {
      const refusal = shownMessage(picker.refused);
      return TextField(h, {
        id: "date-input",
        look: options,
        props: {
          disabled: props.disabled,
          invalid: refusal === undefined ? invalid : true,
        },
        error: refusal ?? options.error,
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
          const isOff = isDisabled || isLoading;
          const { entry } = picker;
          const input = picker.input(entry.reader(control(h.input)));
          const refusedInGroup = group !== undefined && refusal !== undefined;
          return [
            dateSegment(h, {
              picker,
              anchor: picker.anchor,
              isOff,
              theme: {
                segment: "date-input",
                toggleIcon: "date-input-toggle-icon",
                props: {
                  size,
                  status,
                  disabled: isDisabled ? "disabled" : undefined,
                },
              },
              xstyle: [
                wrapperStyles.base,
                wrapperStyles.textField,
                styles.minWidth,
                inputRowSizeStyles[size],
                isDisabled && wrapperStyles.disabled,
                status !== undefined && statusBorderStyles[status],
                status !== undefined &&
                  !isOff &&
                  statusHoverShadowStyles[status],
                boxXstyle,
                options.controlXstyle,
              ],
              input: withStyleX(
                refusedInGroup ? input.attr("aria-invalid", "true") : input,
                [textInputStyles.input, isOff && textInputStyles.inputDisabled],
              )
                .attr("type", "text")
                .attr("placeholder", options.placeholder ?? "Select a date")
                .attr("autocomplete", "off")
                .attr("aria-label", name)
                .attr("aria-busy", isLoading ? "true" : undefined)
                .attr("aria-describedby", describedBy),
              trailing: [
                options.hasClear === true &&
                  props.value !== null &&
                  props.readOnly !== true &&
                  !isOff &&
                  clearButton(
                    h,
                    `Clear ${options.label}`,
                    picker.clear(elementOf(h, "button")),
                  ).key("clear"),
                ...fieldEnd(h, { isLoading, status, isAttached }),
              ],
            }),
            datePopover(
              h,
              picker,
              singleState({
                ...Struct.pick(props, ["min", "max", "today"]),
                value: props.value,
                month: picker.months[0].month,
                disabled: isDisabled,
              }),
              {
                dateConstraints: constraintsWhileLoading(
                  isLoading,
                  options.dateConstraints,
                ),
              },
              picker.opening,
            ),
            refusedInGroup &&
              withStyleX(
                elementOf(h, "span"),
                visuallyHiddenStyles.visuallyHidden,
              )
                .attr("role", "alert")
                .children(refusal),
          ];
        },
      });
    },
  });
};
