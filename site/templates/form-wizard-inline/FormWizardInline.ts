import { stackItem } from "@astryxdesign/core/Stack/stackItem.stylex";
import { spacingVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { Banner } from "astryx-effect/Banner.ts";
import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { CheckboxList } from "astryx-effect/CheckboxList.ts";
import { FieldStatus } from "astryx-effect/FieldStatus.ts";
import {
  FormLayout,
  type FormLayoutDefaults,
} from "astryx-effect/FormLayout.ts";
import { svg } from "astryx-effect/glyph.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { Layout, LayoutContent, LayoutHeader } from "astryx-effect/Layout.ts";
import { MetadataList } from "astryx-effect/MetadataList.ts";
import { makeRadioList } from "astryx-effect/RadioList.ts";
import { Selector } from "astryx-effect/Selector.ts";
import { Spinner } from "astryx-effect/Spinner.ts";
import { Stepper } from "astryx-effect/Stepper.ts";
import { Switch } from "astryx-effect/Switch.ts";
import { Text } from "astryx-effect/Text.ts";
import { showToast, ToastProvider } from "astryx-effect/Toast.ts";
import { VisuallyHidden } from "astryx-effect/VisuallyHidden.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as HtmlCommand from "effect/ui/html/HtmlCommand";
import * as Form from "effect/ui/kit/Form";
import * as Subscription from "effect/ui/Subscription";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";
import {
  Cpu as CpuSvg,
  FlaskConical as FlaskConicalSvg,
  Package as PackageSvg,
  Zap as ZapSvg,
} from "lucide-static";

const Cpu = svg(CpuSvg);
const FlaskConical = svg(FlaskConicalSvg);
const Package = svg(PackageSvg);
const Zap = svg(ZapSvg);

const RepoId = Schema.Literals(["web", "api", "design"]);
const isRepoId = Schema.is(RepoId);

// What the inspect step finds, by repository.
const REPOS = {
  web: {
    name: "northwind/web",
    branch: "main",
    packageManager: "pnpm 11",
    lockfile: "pnpm-lock.yaml",
    testRunner: "Vitest",
    tests: "1,284 tests",
    description: "Marketing site and the signed-in dashboard.",
  },
  api: {
    name: "northwind/api",
    branch: "main",
    packageManager: "npm 10",
    lockfile: "package-lock.json",
    testRunner: "Jest",
    tests: "862 tests",
    description: "GraphQL gateway and the billing workers.",
  },
  design: {
    name: "northwind/design-system",
    branch: "trunk",
    packageManager: "pnpm 11",
    lockfile: "pnpm-lock.yaml",
    testRunner: "Vitest",
    tests: "431 tests",
    description: "Component library published to the internal registry.",
  },
} satisfies Record<typeof RepoId.Type, unknown>;

const TRIGGERS = [
  {
    id: "pr",
    label: "Pull requests",
    description: "Every push to a branch with an open pull request.",
  },
  {
    id: "push",
    label: "Pushes to the default branch",
    description: "Direct commits and merges, after the fact.",
  },
  {
    id: "tag",
    label: "Release tags",
    description: "Tags matching v*, so a release is verified before it ships.",
  },
];

const JOBS = [
  {
    id: "lint",
    label: "Lint",
    description: "ESLint and Prettier over the changed files. Needs 1 GB.",
    memoryGB: 1,
    seconds: 74,
  },
  {
    id: "unit",
    label: "Unit tests",
    description:
      "The full suite, sharded across the available cores. Needs 2 GB.",
    memoryGB: 2,
    seconds: 203,
  },
  {
    id: "build",
    label: "Production build",
    description:
      "The build that would ship, with bundle size reported. Needs 2 GB.",
    memoryGB: 2,
    seconds: 126,
  },
  {
    id: "e2e",
    label: "End-to-end tests",
    description: "Playwright against a preview deployment. Needs 4 GB.",
    memoryGB: 4,
    seconds: 391,
  },
];

const RunnerId = Schema.Literals(["small", "medium", "large"]);
const RunnerList = makeRadioList({ value: RunnerId });

const RUNNERS = {
  small: { label: "Small", memoryGB: 2, cores: 2, rate: "$0.008" },
  medium: { label: "Medium", memoryGB: 4, cores: 4, rate: "$0.016" },
  large: { label: "Large", memoryGB: 8, cores: 8, rate: "$0.032" },
} satisfies Record<typeof RunnerId.Type, unknown>;

const NodeVersion = Schema.Literals(["22", "20", "24"]);
const isNodeVersion = Schema.is(NodeVersion);

const NODE_LABELS = {
  "22": "Node 22 · Active LTS",
  "20": "Node 20 · Maintenance",
  "24": "Node 24 · Current",
} satisfies Record<typeof NodeVersion.Type, string>;

/** What the user has answered so far, valid or not. */
const Draft = Schema.Struct({
  repoId: RepoId,
  triggers: Schema.Array(Schema.String),
  jobs: Schema.Array(Schema.String),
  runnerId: RunnerId,
  nodeVersion: NodeVersion,
  strictBranches: Schema.Boolean,
});
type Draft = typeof Draft.Type;

const Model = Schema.Struct({
  ...Draft.fields,
  // `STEPS.length` once the last step is confirmed.
  step: Schema.Number,
  // The current step's checks: how many passed, and whether the next failed.
  // The steps before it have all passed.
  passedChecks: Schema.Number,
  hasFailed: Schema.Boolean,
});
type Model = typeof Model.Type;

const Message = UiSchema.TaggedEnum({
  PickedRepo: { repoId: RepoId },
  UpdatedTriggers: { triggers: Schema.Array(Schema.String) },
  UpdatedJobs: { jobs: Schema.Array(Schema.String) },
  PickedRunner: { runnerId: RunnerId },
  PickedNodeVersion: { nodeVersion: NodeVersion },
  ToggledStrictBranches: { checked: Schema.Boolean },
  SubmittedStep: {},
  PressedStep: { step: Schema.Number },
  PassedCheck: {},
  FailedCheck: {},
  SettledStep: {},
});
type Message = typeof Message.Type;

type Errors = { readonly [Field in keyof Draft]?: string | undefined };

type DrawFields = (
  h: Html.H<Message>,
  model: Model,
  errors: Errors,
  formLayout: FormLayoutDefaults,
) => View.Children<Message, never>;

interface Check {
  readonly key: string;
  readonly label: string;
  readonly fails?: boolean;
}

/** A step the user fills in, or one that runs its checks by itself. */
type Step = {
  readonly label: string;
  /** The step's result, on its row once it is behind. */
  readonly summary: (draft: Draft) => string;
} & (
  | {
      readonly _tag: "Form";
      readonly submitLabel: string;
      readonly errors: (draft: Draft) => Errors;
      readonly fields: DrawFields;
    }
  | {
      readonly _tag: "Checks";
      readonly checks: (draft: Draft) => readonly Check[];
    }
);

const triggersOf = ({ repoId, triggers }: Draft) =>
  TRIGGERS.filter(({ id }) => triggers.includes(id))
    .map(({ id, label }) =>
      id === "push" ? `pushes to ${REPOS[repoId].branch}` : label.toLowerCase(),
    )
    .join(" and ") || "nothing yet";

const jobsOf = ({ jobs }: Draft) => JOBS.filter(({ id }) => jobs.includes(id));

const jobCountOf = ({ jobs }: Draft) =>
  jobs.length === 1 ? "1 job" : `${String(jobs.length)} jobs`;

const starvedJobOf = (draft: Draft) =>
  jobsOf(draft).find(
    ({ memoryGB }) => memoryGB > RUNNERS[draft.runnerId].memoryGB,
  );

const trialTimeOf = (draft: Draft) => {
  const setup = 38;
  const seconds = jobsOf(draft).reduce((sum, job) => sum + job.seconds, setup);
  return `${String(Math.floor(seconds / 60))}m ${String(seconds % 60).padStart(2, "0")}s`;
};

const repositoryFields: DrawFields = (h, model, errors, formLayout) => {
  const repo = REPOS[model.repoId];
  return [
    Selector(h, {
      key: "repo",
      label: "Repository",
      description: `${repo.description} Default branch is ${repo.branch}.`,
      formLayout,
      props: {
        items: RepoId.literals.map((id) => ({
          value: id,
          label: REPOS[id].name,
        })),
        value: model.repoId,
      },
      onEmit: {
        Picked: ({ value }) =>
          isRepoId(value) ? Message.PickedRepo({ repoId: value }) : undefined,
      },
    }),
    CheckboxList(
      h,
      {
        key: "triggers",
        label: "Run the pipeline on",
        description:
          "Every event you pick costs build minutes, so start with the one that gates a merge.",
        density: "compact",
        formLayout,
        props: {
          value: model.triggers,
          invalid: errors.triggers !== undefined,
        },
        error: errors.triggers,
        onEmit: {
          Updated: ({ value }) => Message.UpdatedTriggers({ triggers: value }),
        },
      },
      TRIGGERS.map(({ id, label, description }) => ({
        value: id,
        label,
        // An element wraps on a narrow screen; a string stays on one line.
        description: h.span.children(description),
      })),
    ),
  ];
};

const pipelineFields: DrawFields = (h, model, errors, formLayout) => [
  CheckboxList(
    h,
    {
      key: "jobs",
      label: "Jobs",
      description:
        "They run in parallel on one machine, so the largest appetite sets the size you need.",
      density: "compact",
      formLayout,
      props: { value: model.jobs, invalid: errors.jobs !== undefined },
      error: errors.jobs,
      onEmit: {
        Updated: ({ value }) => Message.UpdatedJobs({ jobs: value }),
      },
    },
    JOBS.map(({ id, label, description }) => ({
      value: id,
      label,
      description: h.span.children(description),
    })),
  ),
  RunnerList(
    h,
    {
      key: "runner",
      label: "Runner",
      description: "Charged per minute while a job is running.",
      formLayout,
      props: { value: model.runnerId },
      onEmit: {
        Picked: ({ value }) => Message.PickedRunner({ runnerId: value }),
      },
    },
    RunnerId.literals.map((id) => {
      const { label, memoryGB, cores, rate } = RUNNERS[id];
      return {
        value: id,
        label: `${label} · ${String(memoryGB)} GB`,
        description: `${String(cores)} cores, ${rate} per minute.`,
      };
    }),
  ),
  Selector(h, {
    key: "node",
    label: "Node version",
    description: "Used for every job unless a job overrides it.",
    formLayout,
    props: {
      items: NodeVersion.literals.map((value) => ({
        value,
        label: NODE_LABELS[value],
      })),
      value: model.nodeVersion,
    },
    onEmit: {
      Picked: ({ value }) =>
        isNodeVersion(value)
          ? Message.PickedNodeVersion({ nodeVersion: value })
          : undefined,
    },
  }),
];

const reviewFields: DrawFields = (h, model, _errors, formLayout) => {
  const repo = REPOS[model.repoId];
  const runner = RUNNERS[model.runnerId];
  return [
    Card(h, { variant: "muted", padding: 4 }).children(
      MetadataList(h, {}, [
        {
          label: "Repository",
          icon: Icon(h, { icon: Package, size: "sm" }),
          children: repo.name,
        },
        {
          label: "Triggers",
          icon: Icon(h, { icon: Zap, size: "sm" }),
          children: triggersOf(model),
        },
        {
          label: "Runner",
          icon: Icon(h, { icon: Cpu, size: "sm" }),
          children: `${runner.label}, ${String(runner.memoryGB)} GB · Node ${model.nodeVersion}`,
        },
        {
          label: "Toolchain",
          icon: Icon(h, { icon: FlaskConical, size: "sm" }),
          children: `${repo.packageManager} · ${repo.testRunner}, ${repo.tests}`,
        },
      ]),
    ),
    Switch(h, {
      key: "strict-branches",
      label: "Require branches to be up to date before merging",
      labelPosition: "start",
      labelSpacing: "spread",
      formLayout,
      props: { checked: model.strictBranches },
      onToggle: ({ checked }) => Message.ToggledStrictBranches({ checked }),
    }),
  ];
};

const STEPS: readonly Step[] = [
  {
    _tag: "Form",
    label: "Repository",
    submitLabel: "Continue",
    errors: ({ triggers }) => ({
      triggers:
        triggers.length === 0
          ? "Pick at least one event, or nothing would ever start a run."
          : undefined,
    }),
    fields: repositoryFields,
    summary: (draft) => `${REPOS[draft.repoId].name} · ${triggersOf(draft)}`,
  },
  {
    _tag: "Form",
    label: "Pipeline",
    submitLabel: "Start checks",
    errors: ({ jobs }) => ({
      jobs:
        jobs.length === 0
          ? "Pick at least one job for the pipeline to run."
          : undefined,
    }),
    fields: pipelineFields,
    summary: (draft) => {
      const { label, memoryGB } = RUNNERS[draft.runnerId];
      return `${jobCountOf(draft)} · ${label.toLowerCase()} runner, ${String(memoryGB)} GB · Node ${draft.nodeVersion}`;
    },
  },
  {
    _tag: "Checks",
    label: "Connect",
    checks: (draft) => [
      { key: "auth", label: "Authenticating as the Northwind CI app" },
      {
        key: "access",
        label: `Confirming write access to ${REPOS[draft.repoId].name}`,
      },
      {
        key: "webhook",
        label: `Registering a webhook for ${triggersOf(draft)}`,
      },
    ],
    summary: () => "Connected · webhook #4471 · write access confirmed",
  },
  {
    _tag: "Checks",
    label: "Inspect the project",
    checks: ({ repoId }) => [
      { key: "manifest", label: "Reading package.json" },
      { key: "package-manager", label: "Detecting the package manager" },
      { key: "test-runner", label: "Locating the test runner" },
      {
        key: "cache",
        label: `Hashing ${REPOS[repoId].lockfile} for the cache key`,
      },
    ],
    summary: ({ repoId }) => {
      const { packageManager, testRunner, tests } = REPOS[repoId];
      return `${packageManager} · ${testRunner} · ${tests} found`;
    },
  },
  {
    _tag: "Checks",
    label: "Trial run",
    checks: (draft) => [
      {
        key: "provision",
        label: `Provisioning the ${RUNNERS[draft.runnerId].label.toLowerCase()} runner`,
      },
      { key: "install", label: "Restoring the cache and installing" },
      ...jobsOf(draft).map((job) => ({
        key: job.id,
        label: `Running ${job.label.toLowerCase()}`,
        fails: job === starvedJobOf(draft),
      })),
    ],
    summary: (draft) => `${jobCountOf(draft)} passed in ${trialTimeOf(draft)}`,
  },
  {
    _tag: "Form",
    label: "Review and enable",
    submitLabel: "Enable continuous integration",
    errors: () => ({}),
    fields: reviewFields,
    summary: (draft) => `Enabled · ${jobCountOf(draft)} gate every merge`,
  },
];

const PIPELINE_STEP = 1;

const messagesOf = (errors: Errors) =>
  Object.values(errors).filter((error) => error !== undefined);

// Demo only: replace this sleep with the request that runs the check.
const runCheck = ([fails]: readonly [
  fails: boolean,
  step: number,
  check: number,
]) =>
  Stream.fromEffect(
    Effect.as(
      Effect.sleep(Duration.millis(800)),
      fails ? Message.FailedCheck() : Message.PassedCheck(),
    ),
  );

// Leaves a step's last result on screen before the step collapses.
const settleStep = () =>
  Stream.fromEffect(
    Effect.as(Effect.sleep(Duration.millis(560)), Message.SettledStep()),
  );

/** Entering a step drops the results from there on: their inputs may change. */
const enterStep = (step: number) => ({
  step,
  passedChecks: 0,
  hasFailed: false,
});

const Steps = Html.ref("FormWizardInline.Steps", "div");
const StepBody = Html.ref("FormWizardInline.StepBody", "div");

// A form gets the focus itself. Checks give way to the next step on their own,
// so the column holding every step gets it instead, and keeps it.
const focusStep = (step: number) =>
  HtmlCommand.Focus.make({
    ref: STEPS[step]?._tag === "Form" ? StepBody : Steps,
  }).pipe(Command.asNoop);

const styles = stylex.create({
  // Focused only by the wizard, to put the next Tab in the right place.
  focusTarget: { outlineStyle: "none" },
  // Lines the checks' track up with the step's own indicator.
  nestedRail: { marginInlineStart: `calc(-1 * ${spacingVars["--spacing-7"]})` },
});

const drawForm = (
  h: Html.H<Message>,
  model: Model,
  step: Step & { readonly _tag: "Form" },
) => {
  const errors = step.errors(model);
  const problems = messagesOf(errors).length;
  return Form.Form(h, {
    key: step.label,
    onEmit: () => Message.SubmittedStep(),
    view: (form) =>
      form.root(h.form).children(
        FormLayout(h, { defaultOptionality: "optional" }, (formLayout) => [
          ...step.fields(h, model, errors, formLayout),
          HStack(h, { gap: 2, vAlign: "center", wrap: "wrap" }).children(
            Button(h, {
              label: step.submitLabel,
              variant: "primary",
              props: { type: "submit" },
            }),
            model.step > 0 &&
              Button(h, {
                label: "Back",
                variant: "ghost",
                onPress: Message.PressedStep({ step: model.step - 1 }),
              }),
            problems > 0 &&
              FieldStatus(h, {
                type: "error",
                variant: "detached",
                message:
                  problems === 1
                    ? "One problem above needs fixing first."
                    : `${String(problems)} problems above need fixing first.`,
              }),
          ),
        ]),
      ),
  });
};

const drawChecks = (
  h: Html.H<Message>,
  model: Model,
  step: Step & { readonly _tag: "Checks" },
) => {
  const { passedChecks, hasFailed } = model;
  const runner = RUNNERS[model.runnerId];
  const starvedJob = starvedJobOf(model);
  return VStack(h, { gap: 4 }).children(
    Stepper(
      h,
      {
        key: "checks",
        label: `${step.label} checks`,
        activeStep: passedChecks,
        orientation: "vertical",
        density: "compact",
        indicatorPosition: "on-track",
        xstyle: styles.nestedRail,
      },
      step.checks(model).map(({ key, label }, index) => ({
        key,
        label,
        status: statusOf(index, passedChecks, hasFailed),
        indicator:
          index === passedChecks ? drawRunning(h, hasFailed) : undefined,
      })),
    ),
    hasFailed &&
      starvedJob !== undefined &&
      Banner(h, {
        status: "error",
        title: `${starvedJob.label} ran out of memory`,
        description: `The job asked for ${String(starvedJob.memoryGB)} GB and the ${runner.label.toLowerCase()} runner has ${String(runner.memoryGB)} GB. Size the runner up, or drop the job from the pipeline.`,
        endContent: Button(h, {
          label: "Back to the pipeline",
          size: "sm",
          onPress: Message.PressedStep({ step: PIPELINE_STEP }),
        }),
      }),
  );
};

const drawRunning = (h: Html.H<Message>, hasFailed: boolean) =>
  hasFailed
    ? Icon(h, { icon: "error", size: "sm" })
    : Spinner(h, { size: "sm", shade: "inherit" });

const statusOf = (index: number, current: number, hasFailed: boolean) => {
  if (index < current) return "success";
  return index === current && hasFailed ? "error" : undefined;
};

/** The end of a finished step's row: its result, and what pressing it does. */
const drawSummary = (h: Html.H<Message>, step: Step, model: Model) =>
  HStack(h, {
    gap: 3,
    vAlign: "center",
    xstyle: stackItem({ size: "fill" }),
  }).children(
    Text(h, {
      type: "supporting",
      justify: "end",
      maxLines: 1,
      xstyle: stackItem({ size: "fill" }),
    }).children(step.summary(model)),
    Text(h, {
      type: "supporting",
      color: "accent",
      weight: "medium",
      textWrap: "nowrap",
    }).children(step._tag === "Checks" ? "Run again" : "Edit"),
  );

// Checks move on by themselves, so the hand-off is spoken and focus stays put.
const announcementOf = (model: Model) => {
  const step = STEPS[model.step];
  if (step?._tag === "Checks")
    return `${step.label}: ${model.hasFailed ? "failed" : "running"}`;
  return model.step === STEPS.length - 1
    ? "All checks passed. Ready to review and enable."
    : "";
};

export const FormWizardInline = Html.component({
  name: "FormWizardInline",
  model: Model,
  message: Message,
}).make({
  init: () => ({
    repoId: "web" as const,
    triggers: ["pr"],
    jobs: ["lint", "unit", "build"],
    runnerId: "small" as const,
    nodeVersion: "22" as const,
    strictBranches: true,
    ...enterStep(0),
  }),
  update: {
    PickedRepo: ($, { repoId }) => $.evolve({ repoId }),
    UpdatedTriggers: ($, { triggers }) =>
      $.evolve({ triggers: () => triggers }),
    UpdatedJobs: ($, { jobs }) => $.evolve({ jobs: () => jobs }),
    PickedRunner: ($, { runnerId }) => $.evolve({ runnerId }),
    PickedNodeVersion: ($, { nodeVersion }) => $.evolve({ nodeVersion }),
    ToggledStrictBranches: ($, { checked }) =>
      $.evolve({ strictBranches: checked }),
    SubmittedStep: ($) => {
      const step = STEPS[$.model.step];
      if (step?._tag !== "Form" || messagesOf(step.errors($.model)).length > 0)
        return $.model;
      const entered = $.evolve(enterStep($.model.step + 1)).run(
        focusStep($.model.step + 1),
      );
      return $.model.step === STEPS.length - 1
        ? entered.send(
            ToastProvider,
            showToast({
              body: "Continuous integration is on",
              uniqueID: "ci-enabled",
            }),
          )
        : entered;
    },
    PressedStep: ($, { step }) =>
      $.evolve(enterStep(step)).run(focusStep(step)),
    PassedCheck: ($) => $.evolve({ passedChecks: (passed) => passed + 1 }),
    FailedCheck: ($) => $.evolve({ hasFailed: true }),
    SettledStep: ($) => $.evolve(enterStep($.model.step + 1)),
  },
  // A failed check starts nothing, which halts the column there.
  subscriptions: ({ model }) => {
    const step = STEPS[model.step];
    if (step?._tag !== "Checks" || model.hasFailed) return [];
    const check = step.checks(model)[model.passedChecks];
    return [
      check === undefined
        ? Subscription.make(
            "FormWizardInline.settleStep",
            model.step,
            settleStep,
          )
        : Subscription.make(
            "FormWizardInline.runCheck",
            [check.fails === true, model.step, model.passedChecks],
            runCheck,
          ),
    ];
  },
  view: (h, model) =>
    Layout(h, {
      height: "fill",
      contentWidth: 800,
      padding: 5,
      header: LayoutHeader(
        h,
        {},
        VStack(h, { gap: 0.5 }).children(
          Heading(h, { level: 1 }).children("Set up continuous integration"),
          Text(h, { type: "supporting" }).children(
            "Answer the first two steps and the rest check themselves.",
          ),
        ),
      ),
      content: LayoutContent(h, { role: "main" }).children(
        VStack(h, { gap: 6, xstyle: styles.focusTarget })
          .ref(Steps)
          .attr("tabindex", "-1")
          .children(
            VisuallyHidden(h, { as: "div" })
              .attr("aria-live", "polite")
              .children(announcementOf(model)),
            Stepper(
              h,
              {
                label: "Continuous integration setup progress",
                activeStep: model.step,
                orientation: "vertical",
                density: "compact",
                onStepPress: (step) => Message.PressedStep({ step }),
              },
              STEPS.map((step, index) => {
                const isCurrent = index === model.step;
                const isBroken =
                  step._tag === "Form" &&
                  messagesOf(step.errors(model)).length > 0;
                return {
                  label: step.label,
                  status: isBroken
                    ? "error"
                    : statusOf(index, model.step, model.hasFailed),
                  indicator:
                    isCurrent && step._tag === "Checks"
                      ? drawRunning(h, model.hasFailed)
                      : undefined,
                  isDisabled: index > model.step,
                  endContent: index < model.step && drawSummary(h, step, model),
                  children:
                    isCurrent &&
                    VStack(h, {
                      paddingBlockEnd: 2,
                      xstyle: styles.focusTarget,
                    })
                      .ref(StepBody)
                      .attr("tabindex", "-1")
                      .children(
                        step._tag === "Form"
                          ? drawForm(h, model, step)
                          : drawChecks(h, model, step),
                      ),
                };
              }),
            ),
            model.hasFailed &&
              Text(h, { type: "supporting" }).children(
                "Setup is paused at the failed step above. Fix what it found and the remaining checks will pick up from there.",
              ),
          ),
      ),
    }),
});
