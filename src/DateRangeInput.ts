// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `DateRangeInput`, its field for a fine pointer: the kit's
 * `Popover` around its `RangeCalendar` inside `fieldParts.ts`'s field, with the
 * look of Astryx 0.7.35 `DateRangeInput/DateRangeInput.tsx`. `Calendar.ts`
 * draws the popover's calendar.
 *
 * The behavior is the kit's, as `effect/ui/kit/Popover` and
 * `effect/ui/kit/RangeCalendar` document it. The port holds only whether the
 * popover shows and its month. `min`, `max` and `dateConstraints` apply to
 * the calendar alone, so a preset outside them, or a range too short or too
 * long, is the app's to check, with `props.invalid` and `error`. A preset
 * sends the same `Picked`, and so does the clear button, with null.
 *
 * The calendar glyph is drawn inside the button, where Astryx draws a second
 * button out of the tab order.
 *
 * Left out: the popover's hidden close button; `statusVariant:
 * 'tooltip'`, which hides the status message behind hover and focus; use
 * `attached` or `detached` (#146).
 */

import { layerTextReset } from "@astryxdesign/core/Layer/layerTextReset.stylex";
import { overlayPaddingReset } from "@astryxdesign/core/Layout/padding.stylex";
import {
  borderVars,
  colorVars,
  radiusVars,
  spacingVars,
  typeScaleVars,
  typographyVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import * as stylex from "@stylexjs/stylex";
import * as DateTime from "effect/DateTime";
import * as Schema from "effect/Schema";
import * as Command from "effect/ui/Command";
import type * as Component from "effect/ui/Component";
import * as Html from "effect/ui/html/Html";
import * as HtmlCommand from "effect/ui/html/HtmlCommand";
import * as KitDrawer from "effect/ui/kit/Drawer";
import * as KitPopover from "effect/ui/kit/Popover";
import * as KitRangeCalendar from "effect/ui/kit/RangeCalendar";
import * as UiSchema from "effect/ui/UiSchema";
import * as UiView from "effect/ui/View";

import { bottomSheetView, sheetButtonTrigger } from "./BottomSheet.ts";
import {
  type CalendarLookProps,
  DateConstraints,
  drawCalendar,
  unavailableDays,
} from "./Calendar.ts";
import { clearButton } from "./clearButton.ts";
import { openingDay } from "./DateInput.ts";
import { dateMessagesOf } from "./dateMessages.ts";
import {
  attachedStatusIcon,
  type FieldLookProps,
  type FieldStatusType,
  statusBoxStyles,
  TextField,
  wrapperStyles,
} from "./fieldParts.ts";
import { Icon } from "./Icon.ts";
import {
  elementOf,
  layerGutter,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { layerViewportInset } from "./layerViewportInset.stylex.ts";
import { calendarOf, localeIn, localeOf } from "./locale.ts";
import {
  POPOVER_ENTRANCE,
  popoverPositionerStyles,
  popoverStyles,
} from "./Popover.ts";
import {
  popupPresentation,
  type Presentation,
  PresentationKey,
  presentationOpenChanged,
} from "./popupPresentation.ts";
import { RangeAnnouncement } from "./rangeAnnouncement.ts";
import { scopeReads } from "./scope.ts";
import { Spinner } from "./Spinner.ts";
import { surfaceEdgeStyles } from "./surfaceEdge.ts";
import { inputRowSizeStyles } from "./TextInput.ts";

export type DateRangeInputSize = "sm" | "md" | "lg";
export type DateRangeInputStatusType = FieldStatusType;

const COARSE = "@media (pointer: coarse)";
const IOS = "@supports (-webkit-touch-callout: none)";

// Copied from Astryx 0.7.35 `DateRangeInput/DateRangeInput.tsx`, and the
// presets from `DateRangeInput/DateRangePresetList.tsx`. The trigger is a row
// with the glyph, `iconButton`'s box, before the text.
const styles = stylex.create({
  trigger: {
    display: "flex",
    alignItems: "center",
    alignSelf: "stretch",
    gap: spacingVars["--spacing-2"],
    flex: 1,
    minWidth: 0,
    borderWidth: 0,
    borderStyle: "none",
    padding: 0,
    fontFamily: typographyVars["--font-family-body"],
    fontSize: {
      default: typeScaleVars["--text-body-size"],
      [COARSE]: { [IOS]: `max(1rem, ${typeScaleVars["--text-body-size"]})` },
    },
    lineHeight: typeScaleVars["--text-body-leading"],
    color: colorVars["--color-text-primary"],
    backgroundColor: "transparent",
    outline: "none",
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    textAlign: "start",
  },
  text: {
    flex: 1,
    minWidth: 0,
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  triggerPlaceholder: {
    color: colorVars["--color-text-secondary"],
  },
  triggerDisabled: {
    cursor: "default",
  },
  iconButton: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radiusVars["--radius-element"],
  },
  popoverScroll: {
    overflowY: "auto",
    overscrollBehavior: "contain",
    maxBlockSize: stylex.firstThatWorks(
      `calc(${layerViewportInset.maxBlockSize})`,
      `calc(${layerViewportInset.maxBlockSizeFallback})`,
    ),
  },
  popoverLayout: {
    display: "flex",
    flexWrap: "wrap",
    overflow: "clip",
  },
  presetSidebar: {
    display: "flex",
    flexDirection: "column",
    gap: spacingVars["--spacing-1"],
    padding: spacingVars["--spacing-3"],
    borderInlineEndWidth: borderVars["--border-width"],
    borderInlineEndStyle: "solid",
    borderInlineEndColor: colorVars["--color-border-emphasized"],
    borderBlockEndWidth: borderVars["--border-width"],
    borderBlockEndStyle: "solid",
    borderBlockEndColor: colorVars["--color-border-emphasized"],
    marginInlineEnd: `calc(-1 * ${borderVars["--border-width"]})`,
    marginBlockEnd: `calc(-1 * ${borderVars["--border-width"]})`,
    flexGrow: 1,
    minWidth: 140,
  },
  calendarPane: {
    marginInlineStart: borderVars["--border-width"],
    flexBasis: "min-content",
    flexGrow: 1_000_000,
  },
  presetButton: {
    display: "block",
    width: "100%",
    padding: `${spacingVars["--spacing-1"]} ${spacingVars["--spacing-2"]}`,
    margin: 0,
    borderWidth: 0,
    borderStyle: "none",
    borderRadius: radiusVars["--radius-element"],
    backgroundColor: {
      default: "transparent",
      ':hover:where(:not(:disabled,[aria-disabled="true"]))': {
        "@media (hover: hover)": colorVars["--color-overlay-hover"],
      },
    },
    fontFamily: typographyVars["--font-family-body"],
    fontSize: typeScaleVars["--text-label-size"],
    lineHeight: typeScaleVars["--text-label-leading"],
    color: colorVars["--color-text-primary"],
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    textAlign: "start",
  },
  presetButtonActive: {
    backgroundColor: colorVars["--color-accent-muted"],
    color: colorVars["--color-text-accent"],
  },
  presetButtonDisabled: {
    color: colorVars["--color-text-disabled"],
    cursor: "default",
    backgroundColor: "transparent",
  },
  minWidth: {
    minWidth: 180,
  },
  popup: {
    width: "max-content",
  },
});

const Range = Schema.Struct({
  start: Schema.DateTimeUtc,
  end: Schema.DateTimeUtc,
});

const {
  month: _month,
  locale: _locale,
  unavailable: _unavailable,
  ...calendarFields
} = KitRangeCalendar.RangeCalendarProps.fields;

/** `Calendar`'s kit props for a range, without `month`. */
export const DateRangeInputProps = Schema.Struct(calendarFields);
export type DateRangeInputProps = typeof DateRangeInputProps.Type;

/** What the field emits: the range picked, or null when cleared. */
export const DateRangeInputEvents = UiSchema.TaggedEnum({
  Picked: { range: Schema.NullOr(Range) },
});

const DateRangeInputMessage = UiSchema.TaggedEnum({
  PickedDateRangeInput: { range: Range },
  RequestedOpenDateRangeInput: {},
  RequestedCloseDateRangeInput: {},
  RequestedMonthDateRangeInput: { month: Schema.DateTimeUtc },
  PressedClearDateRangeInput: {},
});

const Trigger = Html.ref("AstryxDateRangeInput.trigger", "button");

const openingDate = (props: DateRangeInputProps) =>
  openingDay({ ...props, value: props.value?.start ?? null });

const HeldDateRangeInput = Html.component({
  name: "AstryxDateRangeInput",
  props: Schema.Struct({
    ...calendarFields,
    sheet: Schema.optional(Schema.Boolean),
    tracksPresentation: Schema.optional(Schema.Boolean),
    dateConstraints: Schema.optional(DateConstraints),
  }),
  model: Schema.Struct({
    open: Schema.Boolean,
    month: Schema.DateTimeUtc,
    opens: Schema.Number,
    picked: Schema.NullOr(
      Schema.Struct({ ...Range.fields, occasion: Schema.Number }),
    ),
  }),
  message: DateRangeInputMessage,
  events: DateRangeInputEvents,
  reads: {
    ...scopeReads,
    presentation: { provider: PresentationKey, optional: true },
  },
  restore: false,
}).make({
  init: ({ props }) => ({
    open: false,
    month: openingDate(props),
    opens: 0,
    picked: null,
  }),
  update: {
    PickedDateRangeInput: ($, { range }) => {
      const next = $.evolve({
        open: false,
        picked: (previous) => ({
          ...range,
          occasion: (previous?.occasion ?? 0) + 1,
        }),
      }).emit(DateRangeInputEvents.Picked({ range }));
      return $.props.tracksPresentation
        ? next.send(PresentationKey, presentationOpenChanged(false))
        : next;
    },
    RequestedOpenDateRangeInput: ($) => {
      const next = $.evolve({
        open: true,
        month: openingDate($.props),
        opens: $.model.opens + 1,
      });
      return $.props.tracksPresentation
        ? next.send(PresentationKey, presentationOpenChanged(true))
        : next;
    },
    RequestedCloseDateRangeInput: ($) => {
      const next = $.evolve({ open: false });
      return $.props.tracksPresentation
        ? next.send(PresentationKey, presentationOpenChanged(false))
        : next;
    },
    RequestedMonthDateRangeInput: ($, { month }) => $.evolve({ month }),
    PressedClearDateRangeInput: ($) =>
      $.evolve({ picked: null })
        .emit(DateRangeInputEvents.Picked({ range: null }))
        .run(HtmlCommand.Focus.make({ ref: Trigger }).pipe(Command.asNoop)),
  },
  parts: (p, model) => {
    const anchorId = p.id("anchor");
    const {
      dateConstraints,
      sheet: useSheet,
      tracksPresentation: _tracksPresentation,
      ...props
    } = p.props;
    const shown = { ...props, month: model.month };
    const dateRange = (
      sheet?: Component.Headless.Parts<typeof KitDrawer.Drawer>,
    ) =>
      p.child(KitPopover.Popover, {
        props: {
          open: sheet === undefined && model.open,
          side: "bottom",
          align: "start",
          collisionPadding: layerGutter(p.reads.scope),
          anchor: anchorId,
        },
        onEmit: {
          RequestedOpen: () =>
            DateRangeInputMessage.RequestedOpenDateRangeInput(),
          RequestedClose: () =>
            DateRangeInputMessage.RequestedCloseDateRangeInput(),
          Settled: () => undefined,
        },
        parts: (popover) =>
          p.child(KitRangeCalendar.RangeCalendar, {
            key: useSheet ? String(model.opens) : undefined,
            props: {
              ...shown,
              firstDayOfWeek:
                props.firstDayOfWeek ??
                (props.calendar === "persian" ? undefined : 0),
              locale: localeIn(p.reads.scope),
              unavailable: unavailableDays(shown, dateConstraints),
            },
            onEmit: {
              Picked: ({ start, end }) =>
                DateRangeInputMessage.PickedDateRangeInput({
                  range: { start, end },
                }),
              RequestedMonth: ({ month }) =>
                DateRangeInputMessage.RequestedMonthDateRangeInput({ month }),
            },
            parts: (calendar) => ({
              ...popover,
              open: model.open,
              picked: model.picked,
              sheet,
              close: sheet?.close ?? popover.close,
              trigger:
                sheet === undefined
                  ? popover.trigger
                  : UiView.wrapPart(
                      sheet.trigger,
                      <B extends UiView.PartTarget<"button">>(options: {
                        readonly element: B;
                        readonly disabled?: boolean | undefined;
                      }) => sheetButtonTrigger(sheet.trigger)(options),
                    ),
              button: p.part("button", (b) => b.ref(Trigger)),
              clear: p.part("button", (b) =>
                b
                  .attr("type", "button")
                  .on(
                    "click",
                    DateRangeInputMessage.PressedClearDateRangeInput(),
                  ),
              ),
              calendar,
              anchorId,
              buttonId: p.id("button"),
            }),
          }),
      });
    return useSheet === true
      ? p.child(KitDrawer.Drawer, {
          props: {
            open: model.open,
            swipeDirection: "down",
            virtualKeyboard: true,
          },
          onEmit: {
            RequestedOpen: () =>
              DateRangeInputMessage.RequestedOpenDateRangeInput(),
            RequestedClose: () =>
              DateRangeInputMessage.RequestedCloseDateRangeInput(),
            Settled: () => undefined,
            Snapped: () => undefined,
          },
          parts: dateRange,
        })
      : dateRange();
  },
});

/** A range the popover offers beside the calendar. */
export interface DateRangePreset {
  readonly label: string;
  readonly getRange: () => {
    readonly start: DateTime.DateTime;
    readonly end: DateTime.DateTime;
  };
}

/** The props that draw the field, with Astryx's names and values. */
export interface DateRangeInputLookProps
  extends FieldLookProps, Pick<CalendarLookProps, "dateConstraints"> {
  /** Auto opens a calendar sheet on compact touch screens. The default is popover. */
  readonly presentation?: Presentation | undefined;
  readonly labelTooltip?: string | undefined;
  readonly disabledMessage?: string | undefined;

  /** `md` by default. */
  readonly size?: DateRangeInputSize | undefined;
  /** The button's text while there is no range. Defaults to a localized prompt. */
  readonly placeholder?: string | undefined;
  /** The button that clears a range; `true` by default. */
  readonly hasClear?: boolean | undefined;
  /** A spinner in the field, which disables it. */
  readonly isLoading?: boolean | undefined;
  /** Ranges offered beside the calendar. */
  readonly presets?: readonly DateRangePreset[] | undefined;
}

export interface DateRangeInputOptions<M> extends DateRangeInputLookProps {
  /** Names the instance under its parent; two fields there each need one. */
  readonly key?: string | undefined;
  /** The kit's props, `month` and `locale` aside, and `Field`'s `invalid`. */
  readonly props: DateRangeInputProps & {
    readonly invalid?: boolean | undefined;
  };
  /** `Picked`: the range, or null when cleared. */
  readonly onEmit?:
    | {
        readonly Picked: (
          event: typeof DateRangeInputEvents.Type,
        ) => M | undefined;
      }
    | undefined;
  /** The kit's error part while `props.invalid`; "Invalid value", hidden, when left out. */
  readonly error?: string | undefined;
}

export const DateRangeInputOmittedProps = {
  value: { rule: "kit-owns-it", reason: "The kit's `props.value`." },
  onChange: { rule: "kit-owns-it", reason: "The field's `Picked`." },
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
  minRangeSpan: {
    rule: "kit-owns-it",
    reason: "The app checks the range `Picked` brings.",
  },
  maxRangeSpan: {
    rule: "kit-owns-it",
    reason: "The app checks the range `Picked` brings.",
  },
  numberOfMonths: {
    rule: "kit-owns-it",
    reason: "The kit's `props.months`, two unless it says otherwise.",
  },
  weekStartsOn: {
    rule: "kit-owns-it",
    reason:
      "The kit's `props.firstDayOfWeek`, Sunday for Gregorian and the locale default for Persian.",
  },
  calendar: {
    rule: "kit-owns-it",
    reason:
      "The kit supports Gregorian and Persian months through `props.calendar`.",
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

/** Astryx's `formatRangeDisplay`: the year shows unless both ends are this year. */
const formatRange = (
  range: { readonly start: DateTime.DateTime; readonly end: DateTime.DateTime },
  today: DateTime.DateTime,
  locale: string,
  calendar: string,
) => {
  const start = DateTime.removeTime(range.start);
  const end = DateTime.removeTime(range.end);
  const year = new Intl.DateTimeFormat(locale, {
    calendar,
    year: "numeric",
    timeZone: "UTC",
  });
  const years = [start, end, today].map((date) =>
    DateTime.formatIntl(date, year),
  );
  const format = new Intl.DateTimeFormat(locale, {
    calendar,
    month: "short",
    day: "numeric",
    year: new Set(years).size === 1 ? undefined : "numeric",
    timeZone: "UTC",
  });
  return `${DateTime.formatIntl(start, format)} – ${DateTime.formatIntl(end, format)}`;
};

const sameDay = (a: DateTime.DateTime, b: DateTime.DateTime) =>
  DateTime.Equivalence(DateTime.removeTime(a), DateTime.removeTime(b));

/**
 * A labelled date range field with Astryx's look, over the kit's `Popover`
 * and `RangeCalendar`: the label, the description when there is one, the
 * bordered box with the button showing the range, the message box, and the
 * presets and calendar in a popover. The field keeps whether its popover
 * shows, so a view that draws several gives each a `key`.
 */
const dateRangeInput = <M>(
  h: Html.H<M>,
  options: DateRangeInputOptions<M>,
  tracksPresentation?: boolean,
  useSheet = false,
) => {
  const size = options.size ?? "md";
  const { invalid, ...props } = options.props;
  const system =
    props.calendar ?? (calendarOf(h) === "persian" ? "persian" : "gregory");
  const isLoading = options.isLoading === true;
  const disabled = props.disabled === true || isLoading;
  const placeholder = options.placeholder ?? dateMessagesOf(h).rangePlaceholder;
  const text =
    props.value === null
      ? ""
      : formatRange(props.value, props.today, localeOf(h), system);
  const picked = (range: typeof Range.Type) =>
    options.onEmit?.Picked(DateRangeInputEvents.Picked({ range }));
  return HeldDateRangeInput(h, {
    key: options.key,
    props: {
      ...props,
      calendar: system,
      dateConstraints: options.dateConstraints,
      months: props.months ?? (useSheet ? 1 : 2),
      sheet: useSheet,
      tracksPresentation,
      disabled,
    },
    onEmit: options.onEmit,
    view: (field) => {
      const presets = options.presets ?? [];
      return TextField(h, {
        id: "date-range-input",
        key: options.key,
        disabledMessage: options.disabledMessage,
        look: options,
        props: { disabled, invalid },
        error: options.error,
        label: elementOf(h, "label").attr("for", field.buttonId),
        control: ({
          member,
          status,
          isAttached,
          isDisabled: isOff,
          describedBy,
        }) => {
          const calendar = withStyleX(
            elementOf(h, "div"),
            styles.popoverScroll,
          ).children(
            RangeAnnouncement(h, {
              open: field.open,
              anchor: field.calendar.anchor,
              calendar: system,
            }),
            withStyleX(elementOf(h, "div"), styles.popoverLayout).children(
              presets.length > 0 &&
                withStyleX(
                  withThemeProps(
                    elementOf(h, "div"),
                    "date-range-input-presets",
                    {},
                  ),
                  styles.presetSidebar,
                )
                  .attr("role", "group")
                  .attr("aria-label", dateMessagesOf(h).rangePresets)
                  .children(
                    ...presets.map((preset) => {
                      const isPresetOff = isOff || props.readOnly === true;
                      const range = preset.getRange();
                      const start = DateTime.removeTime(range.start);
                      const end = DateTime.removeTime(range.end);
                      const isActive =
                        props.value !== null &&
                        sameDay(props.value.start, start) &&
                        sameDay(props.value.end, end);
                      return withStyleX(
                        withThemeProps(
                          field
                            .close(elementOf(h, "button"))
                            .key(preset.label)
                            .disabled(isPresetOff)
                            .attr("aria-current", isActive ? "true" : undefined)
                            .on("click", () => picked({ start, end })),
                          "date-range-input-preset",
                          {
                            selected: isActive ? "selected" : undefined,
                            disabled: isPresetOff ? "disabled" : undefined,
                          },
                        ),
                        [
                          focusOutlineStyles.focusVisible,
                          styles.presetButton,
                          isActive && styles.presetButtonActive,
                          isPresetOff && styles.presetButtonDisabled,
                        ],
                      ).children(preset.label);
                    }),
                  ),
              drawCalendar(
                h,
                field.calendar,
                { xstyle: presets.length > 0 && styles.calendarPane },
                presets.length > 0 && props.readOnly !== true
                  ? undefined
                  : (field.sheet ?? field).initialFocus,
              ),
            ),
          );
          return [
            withStyleX(
              withThemeProps(elementOf(h, "div"), "date-range-input", {
                size,
                status,
                disabled: isOff ? "disabled" : undefined,
              }),
              [
                wrapperStyles.base,
                wrapperStyles.textField,
                styles.minWidth,
                inputRowSizeStyles[size],
                isOff && wrapperStyles.disabled,
                statusBoxStyles(status, isOff),
                options.controlXstyle,
              ],
            )
              .attr("id", field.anchorId)
              .children(
                withStyleX(
                  member(
                    field.trigger({
                      element: field
                        .button(elementOf(h, "button"))
                        .attr("id", field.buttonId),
                      disabled: isOff,
                    }),
                  ),
                  [styles.trigger, isOff && styles.triggerDisabled],
                )
                  .attr(
                    "aria-label",
                    `${options.label}: ${text || placeholder}`,
                  )
                  .attr("aria-describedby", describedBy)
                  .children(
                    withStyleX(
                      elementOf(h, "span"),
                      styles.iconButton,
                    ).children(
                      withThemeProps(
                        Icon(h, {
                          icon: "calendar",
                          size: "sm",
                          color: "secondary",
                        }),
                        "date-range-input-toggle-icon",
                        { state: field.open ? "expanded" : "collapsed" },
                      ),
                    ),
                    withStyleX(elementOf(h, "span"), [
                      styles.text,
                      text === "" && styles.triggerPlaceholder,
                    ]).children(text || placeholder),
                  ),
                options.hasClear !== false &&
                  props.value !== null &&
                  !isOff &&
                  props.readOnly !== true &&
                  clearButton(
                    h,
                    `Clear ${options.label}`,
                    field.clear(h.button),
                  ),
                isLoading &&
                  Spinner(h, { size: "sm" }).attr("aria-hidden", "true"),
                attachedStatusIcon(h, status, isAttached),
              ),
            RangeAnnouncement(h, {
              calendar: system,
              value: props.value,
              picked: field.picked,
            }),
            field.sheet === undefined
              ? field.portal(elementOf(h, "div"))?.children(
                  field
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
                          field.popup(elementOf(h, "div")),
                          "popover",
                          {},
                        ),
                        [
                          surfaceEdgeStyles.edgeWithFocusRing,
                          popoverStyles.contentWrapper,
                          popoverStyles.surface,
                          popoverStyles.surfaceViewportFit,
                          styles.popup,
                          POPOVER_ENTRANCE[field.side],
                        ],
                      )
                        .attr("aria-label", dateMessagesOf(h).rangeDialog)
                        .children(calendar),
                    ),
                )
              : bottomSheetView(
                  h,
                  {
                    label: dateMessagesOf(h).rangeDialog,
                    props: { open: field.open },
                    height: "hug",
                  },
                  field.sheet,
                  () => calendar,
                ),
          ];
        },
      });
    },
  });
};

export const DateRangeInput = <M>(
  h: Html.H<M>,
  options: DateRangeInputOptions<M>,
) => {
  const presentation = options.presentation ?? "popover";
  return presentation === "popover"
    ? dateRangeInput(h, options)
    : popupPresentation(h, options.key, { presentation }, (surface) =>
        dateRangeInput(h, options, true, surface === "sheet"),
      );
};
