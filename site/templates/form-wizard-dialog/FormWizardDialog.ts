import { stackItem } from "@astryxdesign/core/Stack/stackItem.stylex";
import * as stylex from "@stylexjs/stylex";
import { Banner } from "astryx-effect/Banner.ts";
import { Button } from "astryx-effect/Button.ts";
import { Center } from "astryx-effect/Center.ts";
import { CheckboxList } from "astryx-effect/CheckboxList.ts";
import { DateInput } from "astryx-effect/DateInput.ts";
import {
  Dialog,
  DialogHeader,
  type DialogParts,
} from "astryx-effect/Dialog.ts";
import { Divider } from "astryx-effect/Divider.ts";
import { Field } from "astryx-effect/Field.ts";
import { FieldStatus } from "astryx-effect/FieldStatus.ts";
import { FormLayout } from "astryx-effect/FormLayout.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import {
  Layout,
  LayoutContent,
  LayoutFooter,
  LayoutHeader,
} from "astryx-effect/Layout.ts";
import { List } from "astryx-effect/List.ts";
import { MetadataList } from "astryx-effect/MetadataList.ts";
import { MultiSelector } from "astryx-effect/MultiSelector.ts";
import { makeRadioList } from "astryx-effect/RadioList.ts";
import { makeSegmentedControl } from "astryx-effect/SegmentedControl.ts";
import { Selector } from "astryx-effect/Selector.ts";
import { Stepper } from "astryx-effect/Stepper.ts";
import { Switch } from "astryx-effect/Switch.ts";
import { TextArea } from "astryx-effect/TextArea.ts";
import { TextInput } from "astryx-effect/TextInput.ts";
import { TimeInput } from "astryx-effect/TimeInput.ts";
import { showToast, ToastProvider } from "astryx-effect/Toast.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Arr from "effect/Array";
import * as DateTime from "effect/DateTime";
import * as Schema from "effect/Schema";
import * as Component from "effect/ui/Component";
import * as Html from "effect/ui/html/Html";
import * as HtmlCommand from "effect/ui/html/HtmlCommand";
import * as KitDialog from "effect/ui/kit/Dialog";
import * as Form from "effect/ui/kit/Form";
import * as Select from "effect/ui/kit/Select";
import * as TimeField from "effect/ui/kit/TimeField";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

const styles = stylex.create({
  // The form adds only its submit: the layout fills the dialog as if it were
  // not there.
  form: { display: "contents" },
  // Takes focus on a step change only to be read out, so it draws no ring.
  stepPanel: { outlineStyle: "none" },
});

/** The fields `validate` checks. */
type CheckedField = "name" | "sections" | "time" | "startDate" | "recipients";
type Errors = Readonly<Record<CheckedField, string | undefined>>;

const Step = Schema.Literals(["report", "schedule", "delivery"]);
type Step = typeof Step.Type;

const STEPS: Record<
  Step,
  { readonly label: string; readonly fields: readonly CheckedField[] }
> = {
  report: { label: "Report", fields: ["name", "sections"] },
  schedule: { label: "Schedule", fields: ["time", "startDate"] },
  delivery: { label: "Delivery", fields: ["recipients"] },
};

const DATASETS = [
  { value: "pipeline", label: "Sales pipeline" },
  { value: "revenue", label: "Revenue and bookings" },
  { value: "churn", label: "Churn and retention" },
  { value: "support", label: "Support tickets" },
  { value: "usage", label: "Product usage" },
];

const SECTIONS = [
  {
    value: "summary",
    label: "Executive summary",
    description: "Headline numbers and week-over-week change.",
  },
  {
    value: "charts",
    label: "Trend charts",
    description: "Twelve-week series for each headline metric.",
  },
  {
    value: "breakdown",
    label: "Segment breakdown",
    description: "Split by region, plan, and account size.",
  },
  {
    value: "anomalies",
    label: "Anomaly callouts",
    description: "Metrics more than two standard deviations off trend.",
  },
];

const RECIPIENTS = [
  { value: "exec", label: "exec-staff@northwind.dev" },
  { value: "sales", label: "Sales leadership (9 people)" },
  { value: "finance", label: "finance@northwind.dev" },
  { value: "amara", label: "Amara Diallo" },
  { value: "felix", label: "Felix Tran" },
];

const TIMEZONES = [
  { value: "pt", label: "Pacific Time (PT)", short: "PT" },
  { value: "et", label: "Eastern Time (ET)", short: "ET" },
  { value: "gmt", label: "Greenwich Mean Time (GMT)", short: "GMT" },
  { value: "cet", label: "Central European Time (CET)", short: "CET" },
];

const WEEKDAYS = [
  { value: "mon", label: "Monday" },
  { value: "tue", label: "Tuesday" },
  { value: "wed", label: "Wednesday" },
  { value: "thu", label: "Thursday" },
  { value: "fri", label: "Friday" },
];

// Demo only: read the date with `DateTime.nowInCurrentZone` in a command.
const TODAY = DateTime.makeUnsafe("2026-11-26T00:00:00Z");

const Cadence = Schema.Literals(["daily", "weekly", "monthly"]);
const CadenceControl = makeSegmentedControl({ value: Cadence });

const Format = Schema.Literals(["pdf", "csv", "both"]);
const FormatList = makeRadioList({ value: Format });

const TextField = Schema.Literals(["name", "note"]);
const SelectorField = Schema.Literals(["dataset", "weekday", "timezone"]);

const FormWizardDialogMessage = UiSchema.TaggedEnum({
  RequestedOpen: {},
  RequestedClose: {},
  ChangedText: { field: TextField, value: Schema.String },
  PickedOption: { field: SelectorField, value: Select.SelectValue },
  UpdatedSections: { value: Schema.Array(Schema.String) },
  PickedCadence: { value: Cadence },
  CommittedTime: { time: Schema.NullOr(TimeField.TimeOfDay) },
  PickedStartDate: { date: Schema.NullOr(Schema.DateTimeUtc) },
  PickedRecipients: { value: Schema.Array(Schema.String) },
  PickedFormat: { value: Format },
  ToggledSkipEmpty: { checked: Schema.Boolean },
  SubmittedStep: {},
  PressedBack: {},
});
const Message = FormWizardDialogMessage;

const Model = Schema.Struct({
  reports: Schema.Array(
    Schema.Struct({ name: Schema.String, runs: Schema.String }),
  ),
  open: Schema.Boolean,
  step: Step,
  // The steps the user has tried to leave: only these show their errors.
  attempted: Schema.Array(Step),
  name: Schema.String,
  dataset: Select.SelectValue,
  sections: Schema.Array(Schema.String),
  cadence: Cadence,
  weekday: Select.SelectValue,
  time: Schema.NullOr(TimeField.TimeOfDay),
  timezone: Select.SelectValue,
  startDate: Schema.NullOr(Schema.DateTimeUtc),
  recipients: Schema.Array(Schema.String),
  format: Format,
  skipEmpty: Schema.Boolean,
  note: Schema.String,
});
type Model = typeof Model.Type;

const NEW_DRAFT: Omit<Model, "reports" | "open"> = {
  step: "report",
  attempted: [],
  name: "",
  dataset: "pipeline",
  sections: ["summary", "charts"],
  cadence: "weekly",
  weekday: "mon",
  time: TimeField.TimeOfDay.make("08:00"),
  timezone: "pt",
  startDate: null,
  recipients: ["exec"],
  format: "pdf",
  skipEmpty: true,
  note: "",
};

const StepPanel = Html.ref("StepPanel", "div");
const focusStep = HtmlCommand.focus(StepPanel, () => Component.noop);

const validate = (model: Model): Errors => ({
  name: model.name.trim() === "" ? "Give the report a name." : undefined,
  sections:
    model.sections.length === 0 ? "Include at least one section." : undefined,
  time: model.time === null ? "Pick a send time." : undefined,
  startDate: model.startDate === null ? "Pick a start date." : undefined,
  recipients:
    model.recipients.length === 0 ? "Add at least one recipient." : undefined,
});

const stepErrors = (model: Model, step: Step) => {
  const errors = validate(model);
  return STEPS[step].fields.flatMap((field) => errors[field] ?? []);
};

/** The errors of a step the user has tried to leave. */
const shownErrors = (model: Model, step: Step) =>
  model.attempted.includes(step) ? stepErrors(model, step) : [];

const stepBeside = (step: Step, offset: 1 | -1) =>
  Step.literals[Step.literals.indexOf(step) + offset];

const runsOf = ({ cadence, weekday, time }: Model) => {
  const at = time ?? "—";
  switch (cadence) {
    case "daily": {
      return `Every weekday at ${at}`;
    }
    case "weekly": {
      const day = WEEKDAYS.find(({ value }) => value === weekday);
      return `${day?.label ?? "—"}s at ${at}`;
    }
    case "monthly": {
      return `1st of the month at ${at}`;
    }
  }
};

type StepView = (
  h: Html.H<typeof Message.Type>,
  model: Model,
  error: (field: CheckedField) => string | undefined,
) => View.Input<typeof Message.Type>;

const reportStep: StepView = (h, model, error) =>
  FormLayout(h).children(
    TextInput(h, {
      key: "name",
      label: "Report name",
      isRequired: true,
      placeholder: "Weekly pipeline review",
      description: "Used as the email subject line.",
      hasAutoFocus: true,
      props: { value: model.name, invalid: error("name") !== undefined },
      error: error("name"),
      onUpdate: ({ value }) => Message.ChangedText({ field: "name", value }),
    }),
    Selector(h, {
      key: "dataset",
      label: "Dataset",
      props: { items: DATASETS, value: model.dataset },
      onEmit: {
        Picked: ({ value }) =>
          Message.PickedOption({ field: "dataset", value }),
      },
    }),
    CheckboxList(
      h,
      {
        key: "sections",
        label: "Sections to include",
        density: "compact",
        props: {
          value: model.sections,
          invalid: error("sections") !== undefined,
        },
        error: error("sections"),
        onEmit: { Updated: ({ value }) => Message.UpdatedSections({ value }) },
      },
      // A text description is cut to one line; an element wraps.
      SECTIONS.map(({ description, ...section }) => ({
        ...section,
        description: h.span(description),
      })),
    ),
  );

const scheduleStep: StepView = (h, model, error) =>
  FormLayout(h).children(
    Field(
      h,
      { key: "cadence", label: "How often" },
      CadenceControl(
        h,
        {
          label: "How often",
          layout: "fill",
          props: { value: model.cadence },
          onEmit: { Picked: ({ value }) => Message.PickedCadence({ value }) },
        },
        [
          { value: "daily", label: "Weekdays" },
          { value: "weekly", label: "Weekly" },
          { value: "monthly", label: "Monthly" },
        ],
      ),
    ),
    model.cadence === "weekly" &&
      Selector(h, {
        key: "weekday",
        label: "Day of the week",
        props: { items: WEEKDAYS, value: model.weekday },
        onEmit: {
          Picked: ({ value }) =>
            Message.PickedOption({ field: "weekday", value }),
        },
      }),
    FormLayout(h, { direction: "horizontal" })
      .key("time-and-zone")
      .children(
        TimeInput(h, {
          key: "time",
          label: "Send at",
          isRequired: true,
          props: { value: model.time, invalid: error("time") !== undefined },
          error: error("time"),
          onEmit: { Committed: ({ time }) => Message.CommittedTime({ time }) },
        }),
        Selector(h, {
          key: "timezone",
          label: "Time zone",
          props: { items: TIMEZONES, value: model.timezone },
          onEmit: {
            Picked: ({ value }) =>
              Message.PickedOption({ field: "timezone", value }),
          },
        }),
      ),
    DateInput(h, {
      key: "start-date",
      label: "First run",
      isRequired: true,
      props: {
        value: model.startDate,
        today: TODAY,
        invalid: error("startDate") !== undefined,
      },
      error: error("startDate"),
      onEmit: { Picked: ({ date }) => Message.PickedStartDate({ date }) },
    }),
    Banner(h, {
      status: "info",
      title: runsOf(model),
      description:
        "Data is cut at the send time, so a report at 08:00 covers everything up to 08:00.",
    }),
  );

const deliveryStep: StepView = (h, model, error) => {
  const zone = TIMEZONES.find(({ value }) => value === model.timezone);
  const count = model.recipients.length;
  return FormLayout(h).children(
    MultiSelector(h, {
      key: "recipients",
      label: "Recipients",
      isRequired: true,
      options: RECIPIENTS,
      hasSearch: true,
      triggerDisplay: "badges",
      description:
        "Groups resolve at send time, so new members are included automatically.",
      props: {
        value: model.recipients,
        invalid: error("recipients") !== undefined,
      },
      error: error("recipients"),
      onEmit: {
        Picked: ({ value }) =>
          Message.PickedRecipients({ value: [value ?? []].flat() }),
        RequestedInputValue: () => undefined,
      },
    }),
    FormatList(
      h,
      {
        key: "format",
        label: "Attachment format",
        size: "sm",
        props: { value: model.format },
        onEmit: { Picked: ({ value }) => Message.PickedFormat({ value }) },
      },
      [
        {
          value: "pdf",
          label: "PDF",
          description: "Best for reading. Charts render as images.",
        },
        {
          value: "csv",
          label: "CSV",
          description: "Raw rows, no charts or summary.",
        },
        {
          value: "both",
          label: "Both",
          description: "PDF in the body, CSV attached.",
        },
      ],
    ),
    Switch(h, {
      key: "skip-empty",
      label: "Skip the send when there is no new data",
      labelPosition: "start",
      labelSpacing: "spread",
      props: { checked: model.skipEmpty },
      onToggle: ({ checked }) => Message.ToggledSkipEmpty({ checked }),
    }),
    TextArea(h, {
      key: "note",
      label: "Note in the email",
      rows: 2,
      htmlMaxLength: 200,
      placeholder: "Numbers are provisional until finance closes the month.",
      props: { value: model.note },
      onUpdate: ({ value }) => Message.ChangedText({ field: "note", value }),
    }),
    Divider(h),
    MetadataList(h, {}, [
      { label: "Report", children: model.name.trim() || "Untitled" },
      { label: "Runs", children: `${runsOf(model)} ${zone?.short ?? ""}` },
      {
        label: "Sent to",
        children:
          count === 0
            ? "—"
            : `${String(count)} ${count === 1 ? "recipient" : "recipients"}`,
      },
    ]),
  );
};

const STEP_VIEWS: Record<Step, StepView> = {
  report: reportStep,
  schedule: scheduleStep,
  delivery: deliveryStep,
};

export const FormWizardDialog = Html.component({
  name: "FormWizardDialog",
  model: Model,
  message: FormWizardDialogMessage,
}).make({
  init: () => ({
    ...NEW_DRAFT,
    open: false,
    reports: [
      { name: "Monthly revenue", runs: "1st of the month at 07:00" },
      { name: "Support backlog", runs: "Every weekday at 09:00" },
    ],
  }),
  update: {
    // Each run starts clean. Resetting here, not on close, keeps the step
    // drawn while the dialog animates out.
    RequestedOpen: ($) => ({ ...$.model, ...NEW_DRAFT, open: true }),
    RequestedClose: ($) => $.evolve({ open: false }),
    ChangedText: ($, { field, value }) => ({ ...$.model, [field]: value }),
    PickedOption: ($, { field, value }) => ({ ...$.model, [field]: value }),
    UpdatedSections: ($, { value }) => $.evolve({ sections: () => value }),
    PickedCadence: ($, { value }) => $.evolve({ cadence: value }),
    CommittedTime: ($, { time }) => $.evolve({ time: () => time }),
    PickedStartDate: ($, { date }) => $.evolve({ startDate: () => date }),
    PickedRecipients: ($, { value }) => $.evolve({ recipients: () => value }),
    PickedFormat: ($, { value }) => $.evolve({ format: value }),
    ToggledSkipEmpty: ($, { checked }) => $.evolve({ skipEmpty: checked }),
    SubmittedStep: ($) => {
      const { step } = $.model;
      const attempted = Arr.union($.model.attempted, [step]);
      // `Form` moves focus to the first invalid field.
      if (stepErrors($.model, step).length > 0)
        return $.evolve({ attempted: () => attempted });
      const next = stepBeside(step, 1);
      if (next !== undefined)
        return $.evolve({ step: next, attempted: () => attempted }).run(
          focusStep,
        );
      const report = { name: $.model.name.trim(), runs: runsOf($.model) };
      return $.evolve({
        open: false,
        reports: (reports) => [...reports, report],
      }).send(
        ToastProvider,
        showToast({
          body: `${report.name} is scheduled · ${report.runs}`,
          uniqueID: "report-scheduled",
        }),
      );
    },
    PressedBack: ($) =>
      $.evolve({ step: (step) => stepBeside(step, -1) ?? step }).run(focusStep),
  },
  view: (h, model) => {
    const { step } = model;
    const errors = validate(model);
    const isAttempted = model.attempted.includes(step);
    const problems = shownErrors(model, step).length;

    const wizard = (dialog: DialogParts) =>
      Form.Form(h, {
        onEmit: { Submitted: () => Message.SubmittedStep() },
        view: (form) =>
          form
            .root(h.form.class(stylex.props(styles.form).className ?? ""))
            .children(
              Layout(h, {
                padding: 4,
                // Both header rows stay pinned while a long step scrolls.
                header: [
                  DialogHeader(h, dialog, {
                    title: "Schedule a report",
                    hasClose: true,
                    hasDivider: false,
                  }),
                  LayoutHeader(
                    h,
                    { hasDivider: false },
                    Stepper(
                      h,
                      {
                        activeStep: Step.literals.indexOf(step),
                        density: "compact",
                        label: "Report setup progress",
                      },
                      Step.literals.map((id) => ({
                        key: id,
                        label: STEPS[id].label,
                        status:
                          shownErrors(model, id).length > 0
                            ? "error"
                            : undefined,
                      })),
                    ),
                  ),
                ],
                content: LayoutContent(h, {
                  role: "group",
                  label: STEPS[step].label,
                  xstyle: styles.stepPanel,
                })
                  .key(step)
                  .ref(StepPanel)
                  .attr("tabindex", "-1")
                  .children(
                    STEP_VIEWS[step](h, model, (field) =>
                      isAttempted ? errors[field] : undefined,
                    ),
                  ),
                footer: LayoutFooter(
                  h,
                  { hasDivider: true },
                  HStack(h, {
                    gap: 2,
                    vAlign: "center",
                    hAlign: "between",
                  }).children(
                    Button(h, {
                      label: "Back",
                      props: { disabled: step === "report" },
                      xstyle: stackItem({ size: "static" }),
                      onPress: Message.PressedBack(),
                    }),
                    HStack(h, { gap: 2, vAlign: "center" }).children(
                      problems > 0 &&
                        FieldStatus(h, {
                          type: "error",
                          variant: "detached",
                          message:
                            problems === 1
                              ? "One problem above needs fixing first."
                              : `${String(problems)} problems above need fixing first.`,
                        }),
                      Button(h, {
                        label:
                          step === "delivery" ? "Schedule report" : "Continue",
                        variant: "primary",
                        props: { type: "submit" },
                        xstyle: stackItem({ size: "static" }),
                      }),
                    ),
                  ),
                ),
              }),
            ),
      });

    return Center(h, { axis: "horizontal" })
      .attr("role", "main")
      .children(
        VStack(h, {
          gap: 5,
          padding: 6,
          width: "100%",
          maxWidth: 720,
        }).children(
          HStack(h, {
            wrap: "wrap",
            gap: 3,
            vAlign: "center",
            hAlign: "between",
          }).children(
            Heading(h, { level: 1 }).children("Reports"),
            Button(h, {
              label: "Schedule a report",
              variant: "primary",
              element: KitDialog.DialogTrigger(h, {
                props: { open: model.open, popupId: "schedule-report" },
                onPress: Message.RequestedOpen(),
              }),
            }),
          ),
          List(
            h,
            { hasDividers: true },
            model.reports.map(({ name, runs }) => ({
              label: name,
              description: runs,
            })),
          ),
          Dialog(
            h,
            {
              width: 620,
              props: {
                open: model.open,
                id: "schedule-report",
                // A stray press outside can't discard a half-finished flow.
                disablePointerDismissal: true,
              },
              onEmit: {
                RequestedOpen: () => Message.RequestedOpen(),
                RequestedClose: () => Message.RequestedClose(),
                Settled: () => undefined,
              },
            },
            wizard,
          ),
        ),
      );
  },
});
