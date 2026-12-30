import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Component from "effect/ui/Component";
import * as Html from "effect/ui/html/Html";
import * as KitTime from "effect/ui/kit/TimeField";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";

import { DateConstraints } from "./Calendar.ts";

const DateChange = UiSchema.TaggedEnum({
  Changed: { value: Schema.String },
  ResetError: {},
});

export const NativeDateEvents = UiSchema.TaggedEnum({
  Picked: { date: Schema.NullOr(Schema.DateTimeUtc) },
});

const dateValue = (value: DateTime.Utc | null | undefined) =>
  value === null || value === undefined ? "" : DateTime.formatIsoDateUtc(value);

const NativeDateValidity = Mount.make(
  "AstryxNativeDate.Validity",
  { args: { invalid: Schema.Boolean } },
  (input: HTMLInputElement, _args, changes) =>
    changes.pipe(
      Stream.runForEach(({ invalid }) =>
        Effect.sync(() => {
          input.setCustomValidity(invalid ? "Choose an available date" : "");
        }),
      ),
      Effect.as(Component.noop),
    ),
);

export const NativeDate = Html.component({
  name: "AstryxNativeDate",
  props: Schema.Struct({
    value: Schema.NullOr(Schema.DateTimeUtc),
    min: Schema.optional(Schema.DateTimeUtc),
    max: Schema.optional(Schema.DateTimeUtc),
    disabled: Schema.optional(Schema.Boolean),
    readOnly: Schema.optional(Schema.Boolean),
    required: Schema.optional(Schema.Boolean),
    name: Schema.optional(Schema.String),
    form: Schema.optional(Schema.String),
    dateConstraints: Schema.optional(DateConstraints),
  }),
  model: Schema.Boolean,
  message: DateChange,
  events: NativeDateEvents,
}).make({
  init: () => false,
  onPropsChange: (props, before) =>
    dateValue(props.value) === dateValue(before.value)
      ? undefined
      : DateChange.ResetError(),
  update: ($, message) => {
    if (message._tag === "ResetError") return false;
    const { value } = message;
    if (value === "")
      return $.set(false).emit(NativeDateEvents.Picked({ date: null }));
    const date = DateTime.make(value);
    if (Option.isNone(date) || DateTime.formatIsoDateUtc(date.value) !== value)
      return $.set(true);
    const day = date.value;
    const { min, max, dateConstraints } = $.props;
    const invalid =
      (min !== undefined &&
        DateTime.isLessThan(day, DateTime.removeTime(min))) ||
      (max !== undefined &&
        DateTime.isGreaterThan(day, DateTime.removeTime(max))) ||
      dateConstraints?.some((allows) => !allows(day)) === true;
    return invalid
      ? $.set(true)
      : $.set(false).emit(NativeDateEvents.Picked({ date: day }));
  },
  parts: (p, invalid) => ({
    invalid,
    input: p.part("input", (b) =>
      b
        .attrs({
          type: "date",
          name: p.props.name,
          form: p.props.form,
          min: p.props.min === undefined ? undefined : dateValue(p.props.min),
          max: p.props.max === undefined ? undefined : dateValue(p.props.max),
          required: p.props.required === true ? "" : undefined,
          readonly: p.props.readOnly === true ? "" : undefined,
        })
        .value(dateValue(p.props.value))
        .disabled(p.props.disabled === true)
        .on("change", ({ value }) => DateChange.Changed({ value }))
        .onMount(NativeDateValidity({ invalid })),
    ),
  }),
});

export const nativeTime = <M>(
  h: Html.H<M>,
  props: Pick<
    KitTime.TimeFieldProps,
    "value" | "seconds" | "name" | "form" | "required" | "disabled" | "readOnly"
  >,
  commit: ((event: KitTime.TimeFieldEvents) => M | undefined) | undefined,
) =>
  h.input
    .attrs({
      type: "time",
      name: props.name,
      form: props.form,
      step:
        props.seconds === true || props.value?.length === 8 ? "1" : undefined,
      required: props.required === true ? "" : undefined,
      readonly: props.readOnly === true ? "" : undefined,
    })
    .value(props.value ?? "")
    .disabled(props.disabled === true)
    .on("change", ({ value }) => {
      if (value === "")
        return commit?.(KitTime.TimeFieldEvents.Committed({ time: null }));
      const time = Schema.decodeUnknownOption(KitTime.TimeOfDay)(value);
      return Option.isSome(time)
        ? commit?.(KitTime.TimeFieldEvents.Committed({ time: time.value }))
        : undefined;
    });
