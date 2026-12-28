import { stackItem } from "@astryxdesign/core/Stack/stackItem.stylex";
import * as stylex from "@stylexjs/stylex";
import { Badge } from "astryx-effect/Badge.ts";
import { Banner } from "astryx-effect/Banner.ts";
import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { CheckboxInput } from "astryx-effect/CheckboxInput.ts";
import { CheckboxList } from "astryx-effect/CheckboxList.ts";
import { Divider } from "astryx-effect/Divider.ts";
import { Field } from "astryx-effect/Field.ts";
import { FormLayout } from "astryx-effect/FormLayout.ts";
import { Grid } from "astryx-effect/Grid.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import {
  Layout,
  LayoutContent,
  LayoutFooter,
  LayoutHeader,
} from "astryx-effect/Layout.ts";
import { MetadataList } from "astryx-effect/MetadataList.ts";
import { NumberInput } from "astryx-effect/NumberInput.ts";
import { makeRadioList } from "astryx-effect/RadioList.ts";
import { SelectableCard } from "astryx-effect/SelectableCard.ts";
import { Selector } from "astryx-effect/Selector.ts";
import { Stepper } from "astryx-effect/Stepper.ts";
import { Switch } from "astryx-effect/Switch.ts";
import { Text } from "astryx-effect/Text.ts";
import { TextArea } from "astryx-effect/TextArea.ts";
import { TextInput } from "astryx-effect/TextInput.ts";
import { showToast, ToastProvider } from "astryx-effect/Toast.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Arr from "effect/Array";
import * as Schema from "effect/Schema";
import * as Component from "effect/ui/Component";
import * as Html from "effect/ui/html/Html";
import * as HtmlCommand from "effect/ui/html/HtmlCommand";
import * as HtmlSubscription from "effect/ui/html/HtmlSubscription";
import * as Form from "effect/ui/kit/Form";
import * as Select from "effect/ui/kit/Select";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

const NARROW_QUERY = "(max-width: 640px)";

const styles = stylex.create({
  // The form adds only its submit: the layout fills the page as if it were
  // not there.
  form: { display: "contents" },
  // Takes focus on a step change only to be read out, so it draws no ring.
  stepHeading: { outlineStyle: "none" },
  // Both footer zones start from no width, so the step counter stays centered
  // whatever the buttons say.
  footerZone: { flexBasis: 0 },
  // On a phone the buttons move to a line of their own instead of shrinking.
  footerActions: { minWidth: "fit-content" },
});

/** The fields `validate` checks. */
type CheckedField = "name" | "slug" | "invites" | "seats" | "terms";
type Errors = Readonly<Record<CheckedField, string | undefined>>;

const Step = Schema.Literals(["workspace", "team", "plan", "review"]);
type Step = typeof Step.Type;

const STEPS: Record<
  Step,
  {
    readonly label: string;
    readonly heading: string;
    readonly description: string;
    readonly isOptional?: boolean;
    readonly fields: readonly CheckedField[];
  }
> = {
  workspace: {
    label: "Workspace",
    heading: "Workspace details",
    description:
      "Name your workspace and pick where its data lives. The region is permanent — moving data later means a migration.",
    fields: ["name", "slug"],
  },
  team: {
    label: "Team",
    heading: "Invite your team",
    description:
      "Teammates get an email when the workspace is created. You can skip this and invite people later from settings.",
    isOptional: true,
    fields: ["invites"],
  },
  plan: {
    label: "Plan",
    heading: "Choose a plan",
    description:
      "Billed monthly per seat. Change plans or add capabilities at any time from workspace settings.",
    fields: ["seats"],
  },
  review: {
    label: "Review",
    heading: "Review and create",
    description:
      "Nothing is saved until you create the workspace. Use the steps above to go back and edit.",
    fields: ["terms"],
  },
};

const REGIONS = [
  { value: "us-east", label: "US East (N. Virginia)" },
  { value: "us-west", label: "US West (Oregon)" },
  { value: "eu-central", label: "EU Central (Frankfurt)" },
  { value: "ap-southeast", label: "Asia Pacific (Singapore)" },
];

const Visibility = Schema.Literals(["invite", "domain", "open"]);
const VisibilityList = makeRadioList({ value: Visibility });

const VISIBILITIES: Record<
  typeof Visibility.Type,
  {
    readonly label: string;
    readonly description: string;
    readonly summary: string;
  }
> = {
  invite: {
    label: "Invite only",
    description: "People join only when an admin invites them.",
    summary: "Invite only",
  },
  domain: {
    label: "Same domain",
    description:
      "Anyone with a verified @northwind.dev address can join without an invite.",
    summary: "Anyone at northwind.dev",
  },
  open: {
    label: "Anyone",
    description: "Anyone with the workspace link can request to join.",
    summary: "Anyone with the link",
  },
};

const Role = Schema.Literals(["admin", "member", "guest"]);
const RoleList = makeRadioList({ value: Role });

const ROLES: Record<
  typeof Role.Type,
  { readonly label: string; readonly description: string }
> = {
  admin: {
    label: "Admin",
    description: "Manage billing, members, and workspace settings.",
  },
  member: {
    label: "Member",
    description: "Create and edit projects. No access to admin settings.",
  },
  guest: {
    label: "Guest",
    description: "View and comment on projects they are added to.",
  },
};

const Plan = Schema.Literals(["starter", "growth", "scale"]);

const PLANS: Record<
  typeof Plan.Type,
  {
    readonly label: string;
    readonly pricePerSeat: number;
    readonly seatLimit: number;
    readonly description: string;
    readonly isRecommended?: boolean;
  }
> = {
  starter: {
    label: "Starter",
    pricePerSeat: 0,
    seatLimit: 5,
    description: "Up to 5 members, 3 projects, community support.",
  },
  growth: {
    label: "Growth",
    pricePerSeat: 24,
    seatLimit: 250,
    description: "Unlimited projects, integrations, and standard support.",
    isRecommended: true,
  },
  scale: {
    label: "Scale",
    pricePerSeat: 48,
    seatLimit: 2000,
    description: "Advanced controls, a 99.9% SLA, and a dedicated CSM.",
  },
};

const ADDONS = [
  {
    id: "sso",
    label: "SSO / SAML",
    price: 3,
    description: "Single sign-on through Okta, Entra ID, or Google.",
  },
  {
    id: "audit",
    label: "Audit log export",
    price: 2,
    description: "Stream workspace audit events to your SIEM.",
  },
  {
    id: "support",
    label: "Priority support",
    price: 6,
    description: "Four-hour response target, 24/5.",
  },
];

const TAKEN_SLUGS = new Set(["admin", "app", "api", "northwind", "support"]);

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/u;
const SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/u;

const TextField = Schema.Literals(["name", "slug", "invites", "inviteNote"]);
const SwitchField = Schema.Literals(["sendNow", "digest", "terms"]);

const FormWizardMessage = UiSchema.TaggedEnum({
  ChangedViewport: { isNarrow: Schema.Boolean },
  ChangedText: { field: TextField, value: Schema.String },
  Toggled: { field: SwitchField, checked: Schema.Boolean },
  PickedRegion: { value: Select.SelectValue },
  PickedVisibility: { value: Visibility },
  PickedRole: { value: Role },
  PickedPlan: { plan: Plan },
  UpdatedSeats: { value: Schema.NullOr(Schema.Number) },
  UpdatedAddons: { value: Schema.Array(Schema.String) },
  SubmittedStep: {},
  PressedStep: { step: Step },
  PressedSkip: {},
  PressedCancel: {},
});
const Message = FormWizardMessage;

const Model = Schema.Struct({
  isNarrow: Schema.Boolean,
  step: Step,
  // The steps the user has tried to leave: only these show their errors.
  attempted: Schema.Array(Step),
  name: Schema.String,
  slug: Schema.String,
  region: Select.SelectValue,
  visibility: Visibility,
  invites: Schema.String,
  role: Role,
  sendNow: Schema.Boolean,
  inviteNote: Schema.String,
  plan: Plan,
  seats: Schema.NullOr(Schema.Number),
  addons: Schema.Array(Schema.String),
  digest: Schema.Boolean,
  terms: Schema.Boolean,
});
type Model = typeof Model.Type;

const StepHeading = Html.ref("StepHeading", "h2");

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const counted = (count: number, one: string, many: string) =>
  `${String(count)} ${count === 1 ? one : many}`;

const parseEmails = (invites: string) =>
  invites
    .split(/[\n,]/u)
    .map((line) => line.trim())
    .filter((line) => line !== "");

const slugError = (slug: string) => {
  if (slug.trim() === "") return "Enter a URL for the workspace.";
  if (!SLUG_PATTERN.test(slug))
    return "Use lowercase letters, numbers, and hyphens, starting and ending with a letter or number.";
  if (TAKEN_SLUGS.has(slug)) return `terrace.app/${slug} is already taken.`;
  return undefined;
};

const seatsError = (model: Model) => {
  const seats = model.seats ?? 0;
  const { label, seatLimit } = PLANS[model.plan];
  const invited = parseEmails(model.invites).length;
  if (seats < 1) return "A workspace needs at least one seat.";
  if (seats > seatLimit)
    return `${label} tops out at ${String(seatLimit)} seats. Choose a larger plan or reduce the seat count.`;
  if (seats < invited + 1)
    return `You are inviting ${counted(invited, "person", "people")} plus yourself, so you need at least ${String(invited + 1)} seats.`;
  return undefined;
};

/** The one copy of the rules: it gates Next, tints the steps and fills the review. */
const validate = (model: Model): Errors => {
  const invalidEmails = parseEmails(model.invites).filter(
    (email) => !EMAIL_PATTERN.test(email),
  );
  return {
    name:
      model.name.trim() === "" ? "Enter a name for the workspace." : undefined,
    slug: slugError(model.slug),
    invites:
      invalidEmails.length > 0
        ? `Not a valid email address: ${invalidEmails.join(", ")}`
        : undefined,
    seats: seatsError(model),
    terms: model.terms
      ? undefined
      : "Accept the terms to create the workspace.",
  };
};

const stepErrors = (errors: Errors, step: Step) =>
  STEPS[step].fields.flatMap((field) => errors[field] ?? []);

/** The errors of a step the user has tried to leave. */
const shownErrors = (model: Model, step: Step) =>
  model.attempted.includes(step) ? stepErrors(validate(model), step) : [];

const stepBeside = (step: Step, offset: 1 | -1) =>
  Step.literals[Step.literals.indexOf(step) + offset];

const costOf = (model: Model) => {
  const plan = PLANS[model.plan].pricePerSeat;
  const addons = ADDONS.filter(({ id }) => model.addons.includes(id)).reduce(
    (sum, { price }) => sum + price,
    0,
  );
  return { plan, addons, total: (plan + addons) * (model.seats ?? 0) };
};

const focusHeading = HtmlCommand.focus(StepHeading, () => Component.noop);

type StepView = (
  h: Html.H<typeof Message.Type>,
  model: Model,
  error: (field: CheckedField) => string | undefined,
) => View.Input<typeof Message.Type>;

const workspaceStep: StepView = (h, model, error) =>
  FormLayout(h).children(
    TextInput(h, {
      key: "name",
      label: "Workspace name",
      isRequired: true,
      placeholder: "Acme Inc.",
      props: { value: model.name, invalid: error("name") !== undefined },
      error: error("name"),
      onUpdate: ({ value }) => Message.ChangedText({ field: "name", value }),
    }),
    TextInput(h, {
      key: "slug",
      label: "Workspace URL",
      isRequired: true,
      placeholder: "acme",
      description: `terrace.app/${model.slug.trim() || "your-workspace"}`,
      props: { value: model.slug, invalid: error("slug") !== undefined },
      error: error("slug"),
      onUpdate: ({ value }) => Message.ChangedText({ field: "slug", value }),
    }),
    Selector(h, {
      key: "region",
      label: "Data region",
      description: "Where projects, files, and audit logs are stored at rest.",
      props: { items: REGIONS, value: model.region },
      onEmit: { Picked: ({ value }) => Message.PickedRegion({ value }) },
    }),
    VisibilityList(
      h,
      {
        key: "visibility",
        label: "Who can join",
        props: { value: model.visibility },
        onEmit: { Picked: ({ value }) => Message.PickedVisibility({ value }) },
      },
      Visibility.literals.map((value) => ({
        value,
        label: VISIBILITIES[value].label,
        description: VISIBILITIES[value].description,
      })),
    ),
  );

const teamStep: StepView = (h, model, error) => {
  const emails = parseEmails(model.invites);
  return FormLayout(h).children(
    TextArea(h, {
      key: "invites",
      label: "Email addresses",
      rows: 4,
      placeholder: "jordan@acme.com\npriya@acme.com",
      description: "One address per line, or separate them with commas.",
      props: { value: model.invites, invalid: error("invites") !== undefined },
      error: error("invites"),
      status:
        emails.length > 0
          ? {
              type: "success",
              message: `${counted(emails.length, "address", "addresses")} ready to invite.`,
            }
          : undefined,
      onUpdate: ({ value }) => Message.ChangedText({ field: "invites", value }),
    }),
    RoleList(
      h,
      {
        key: "role",
        label: "Default role for invitees",
        description:
          "Each person's role can be changed individually after they join.",
        props: { value: model.role },
        onEmit: { Picked: ({ value }) => Message.PickedRole({ value }) },
      },
      Role.literals.map((value) => ({ value, ...ROLES[value] })),
    ),
    Divider(h),
    Switch(h, {
      key: "send-now",
      label: "Send invites as soon as the workspace is created",
      description:
        "Turn this off to create the workspace now and send invites yourself later.",
      labelPosition: "start",
      labelSpacing: "spread",
      props: { checked: model.sendNow },
      onToggle: ({ checked }) => Message.Toggled({ field: "sendNow", checked }),
    }),
    model.sendNow &&
      TextArea(h, {
        key: "invite-note",
        label: "Add a note to the invite",
        rows: 2,
        htmlMaxLength: 280,
        placeholder: "We're moving planning off email — join us here.",
        props: { value: model.inviteNote },
        onUpdate: ({ value }) =>
          Message.ChangedText({ field: "inviteNote", value }),
      }),
  );
};

const planStep: StepView = (h, model, error) => {
  const { label, seatLimit } = PLANS[model.plan];
  const cost = costOf(model);
  return [
    FormLayout(h).children(
      Field(
        h,
        { key: "plan", label: "Plan" },
        Grid(h, { columns: { minWidth: 200 }, gap: 3 }).children(
          Plan.literals.map((id) => {
            const plan = PLANS[id];
            return SelectableCard(
              h,
              {
                key: id,
                label: `${plan.label} plan`,
                padding: 4,
                props: { checked: model.plan === id },
                onEmit: { Toggled: () => Message.PickedPlan({ plan: id }) },
              },
              VStack(h, { gap: 2 }).children(
                HStack(h, {
                  gap: 2,
                  vAlign: "center",
                  hAlign: "between",
                }).children(
                  Text(h, { type: "label" }).children(plan.label),
                  plan.isRecommended &&
                    Badge(h, { variant: "success", label: "Recommended" }),
                ),
                Text(h, { type: "large", weight: "bold" }).children(
                  plan.pricePerSeat === 0
                    ? "Free"
                    : `${usd.format(plan.pricePerSeat)}/seat`,
                ),
                Text(h, { type: "supporting", color: "secondary" }).children(
                  plan.description,
                ),
              ),
            );
          }),
        ),
      ),
      NumberInput(h, {
        key: "seats",
        label: "Seats",
        description: `Includes you. ${label} allows up to ${String(seatLimit)}.`,
        props: {
          value: model.seats,
          min: 1,
          max: seatLimit,
          // Keeps a typed count over the plan's limit, so its error can show.
          allowOutOfRange: true,
          format: { maximumFractionDigits: 0 },
          invalid: error("seats") !== undefined,
        },
        error: error("seats"),
        onEmit: {
          Updated: ({ value }) => Message.UpdatedSeats({ value }),
          Committed: ({ value }) => Message.UpdatedSeats({ value }),
        },
      }),
      CheckboxList(
        h,
        {
          key: "addons",
          label: "Add-ons",
          description: "Billed per seat alongside the plan.",
          props: { value: model.addons },
          onEmit: { Updated: ({ value }) => Message.UpdatedAddons({ value }) },
        },
        ADDONS.map((addon) => ({
          value: addon.id,
          label: `${addon.label} — ${usd.format(addon.price)}/seat`,
          description: addon.description,
        })),
      ),
      Divider(h),
      Switch(h, {
        key: "digest",
        label: "Weekly usage digest",
        description:
          "Email admins a summary of seats and activity every Monday.",
        labelPosition: "start",
        labelSpacing: "spread",
        props: { checked: model.digest },
        onToggle: ({ checked }) =>
          Message.Toggled({ field: "digest", checked }),
      }),
    ),
    Card(h, { variant: "muted", padding: 5 }).children(
      HStack(h, { gap: 3, vAlign: "center", hAlign: "between" }).children(
        VStack(h, { gap: 0.5 }).children(
          Text(h, { type: "label" }).children("Estimated monthly cost"),
          Text(h, { type: "supporting", color: "secondary" }).children(
            `${counted(model.seats ?? 0, "seat", "seats")} × ${usd.format(cost.plan + cost.addons)}`,
            cost.addons > 0 &&
              ` (${usd.format(cost.plan)} plan + ${usd.format(cost.addons)} add-ons)`,
          ),
        ),
        Text(h, { type: "display-3" }).children(usd.format(cost.total)),
      ),
    ),
  ];
};

const reviewStep: StepView = (h, model, error) => {
  const emails = parseEmails(model.invites);
  const plan = PLANS[model.plan];
  const cost = costOf(model);
  const addons = ADDONS.filter(({ id }) => model.addons.includes(id));
  const outstanding = Step.literals.filter(
    (step) => step !== "review" && shownErrors(model, step).length > 0,
  );
  const [firstOutstanding] = outstanding;
  return [
    firstOutstanding !== undefined &&
      Banner(h, {
        status: "error",
        title: `${counted(outstanding.length, "step needs", "steps need")} attention`,
        children: VStack(h, { gap: 2 }).children(
          outstanding.map((step) =>
            Text(h, { type: "supporting" }).children(
              Text(h, { type: "inherit", weight: "bold" }).children(
                STEPS[step].label,
              ),
              `: ${shownErrors(model, step).join(" ")}`,
            ),
          ),
          HStack(h, { gap: 2 }).children(
            Button(h, {
              label: `Go to ${STEPS[firstOutstanding].label}`,
              size: "sm",
              onPress: Message.PressedStep({ step: firstOutstanding }),
            }),
          ),
        ),
      }),
    MetadataList(h, {}, [
      { label: "Workspace name", children: model.name.trim() || "—" },
      {
        label: "Workspace URL",
        children: `terrace.app/${model.slug.trim() || "—"}`,
      },
      {
        label: "Data region",
        children: REGIONS.find(({ value }) => value === model.region)?.label,
      },
      {
        label: "Who can join",
        children: VISIBILITIES[model.visibility].summary,
      },
      {
        label: "Invitations",
        children:
          emails.length === 0
            ? "None"
            : `${counted(emails.length, "person", "people")} as ${ROLES[model.role].label}${model.sendNow ? "" : ", sent later"}`,
      },
      {
        label: "Plan",
        children:
          plan.pricePerSeat === 0
            ? `${plan.label} (Free)`
            : `${plan.label} · ${usd.format(plan.pricePerSeat)}/seat`,
      },
      {
        label: "Add-ons",
        children: addons.map(({ label }) => label).join(", ") || "None",
      },
      {
        label: "Estimated monthly cost",
        children: `${usd.format(cost.total)} · ${counted(model.seats ?? 0, "seat", "seats")}`,
      },
    ]),
    Divider(h),
    CheckboxInput(h, {
      key: "terms",
      label: "I agree to the Terms of Service and the Data Processing Addendum",
      props: { checked: model.terms, invalid: error("terms") !== undefined },
      error: error("terms"),
      onEmit: {
        Toggled: ({ checked }) => Message.Toggled({ field: "terms", checked }),
      },
    }),
  ];
};

const STEP_VIEWS: Record<Step, StepView> = {
  workspace: workspaceStep,
  team: teamStep,
  plan: planStep,
  review: reviewStep,
};

export const FormWizard = Html.component({
  name: "FormWizard",
  model: Model,
  message: FormWizardMessage,
}).make({
  init: () => ({
    isNarrow: false,
    step: "workspace" as const,
    attempted: [],
    name: "Northwind Robotics",
    slug: "northwind-robotics",
    region: "us-east",
    visibility: "invite" as const,
    invites:
      "amara.diallo@northwind.dev\nfelix.tran@northwind.dev\nrosa.marchetti@northwind.dev",
    role: "member" as const,
    sendNow: true,
    inviteNote: "",
    plan: "growth" as const,
    seats: 8,
    addons: ["audit"],
    digest: true,
    terms: false,
  }),
  update: {
    ChangedViewport: ($, { isNarrow }) => $.evolve({ isNarrow }),
    ChangedText: ($, { field, value }) => ({ ...$.model, [field]: value }),
    Toggled: ($, { field, checked }) => ({ ...$.model, [field]: checked }),
    PickedRegion: ($, { value }) => $.evolve({ region: () => value }),
    PickedVisibility: ($, { value }) => $.evolve({ visibility: value }),
    PickedRole: ($, { value }) => $.evolve({ role: value }),
    PickedPlan: ($, { plan }) => $.evolve({ plan }),
    UpdatedSeats: ($, { value }) => $.evolve({ seats: () => value }),
    UpdatedAddons: ($, { value }) => $.evolve({ addons: () => value }),
    SubmittedStep: ($) => {
      const { step } = $.model;
      const errors = validate($.model);
      const isBroken = (other: Step) => stepErrors(errors, other).length > 0;
      const attempted = Arr.union($.model.attempted, [step]);
      // `Form` moves focus to the first invalid field.
      if (isBroken(step)) return $.evolve({ attempted: () => attempted });
      const next = stepBeside(step, 1);
      if (next !== undefined)
        return $.evolve({ step: next, attempted: () => attempted }).run(
          focusHeading,
        );
      // A step passed over with the stepper can still be broken.
      const broken = Step.literals.find(isBroken);
      if (broken !== undefined)
        return $.evolve({
          step: broken,
          attempted: () => Arr.union(attempted, [broken]),
        });
      // Demo only: replace this toast with the call that performs the action.
      return $.send(
        ToastProvider,
        showToast({
          body: "Demo: your workspace would be created here",
          uniqueID: "create-workspace",
        }),
      );
    },
    // Any step is reachable, and moving forward counts as trying to leave.
    PressedStep: ($, { step }) => {
      const { step: from, attempted } = $.model;
      const isForward =
        Step.literals.indexOf(step) > Step.literals.indexOf(from);
      return $.evolve({
        step,
        attempted: () => (isForward ? Arr.union(attempted, [from]) : attempted),
      }).run(focusHeading);
    },
    // Skipping declines the step, so it clears what the step would send.
    PressedSkip: ($) =>
      $.evolve({ step: "plan" as const, invites: "", inviteNote: "" }).run(
        focusHeading,
      ),
    PressedCancel: ($) =>
      // Demo only: replace this toast with the call that performs the action.
      $.send(
        ToastProvider,
        showToast({
          body: "Demo: leaving workspace setup would return you to the app here",
          uniqueID: "cancel-workspace",
        }),
      ),
  },
  subscriptions: () => [
    HtmlSubscription.onMediaQuery(NARROW_QUERY, (isNarrow) =>
      Message.ChangedViewport({ isNarrow }),
    ),
  ],
  view: (h, model) => {
    const { step } = model;
    const { heading, description, isOptional } = STEPS[step];
    const activeStep = Step.literals.indexOf(step);
    const previous = stepBeside(step, -1);
    const isAttempted = model.attempted.includes(step);
    const errors = validate(model);

    const header = LayoutHeader(
      h,
      { hasDivider: false },
      VStack(h, { gap: model.isNarrow ? 3 : 5 }).children(
        HStack(h, { wrap: "wrap", gap: 3, vAlign: "center" }).children(
          Heading(h, {
            level: 1,
            xstyle: stackItem({ size: "fill" }),
          }).children("Create workspace"),
          Button(h, {
            label: "Cancel",
            variant: "ghost",
            onPress: Message.PressedCancel(),
          }),
        ),
        Stepper(
          h,
          {
            activeStep,
            label: "Create workspace progress",
            indicatorPosition: "on-track",
            onStepPress: (index) =>
              Message.PressedStep({ step: Step.literals[index] ?? step }),
          },
          Step.literals.map((id) => ({
            key: id,
            label: STEPS[id].label,
            isOptional: STEPS[id].isOptional,
            status: shownErrors(model, id).length > 0 ? "error" : undefined,
          })),
        ),
      ),
    );

    const footer = LayoutFooter(
      h,
      { hasDivider: true },
      HStack(h, { wrap: "wrap", gap: 3, vAlign: "center" }).children(
        HStack(h, {
          xstyle: [stackItem({ size: "fill" }), styles.footerZone],
        }).children(
          isOptional &&
            Button(h, {
              label: "Skip",
              variant: "ghost",
              onPress: Message.PressedSkip(),
            }),
        ),
        Text(h, { type: "supporting", color: "secondary" }).children(
          `${String(activeStep + 1)} of ${String(Step.literals.length)}`,
        ),
        HStack(h, {
          wrap: "wrap",
          gap: 3,
          hAlign: "end",
          xstyle: [
            stackItem({ size: "fill" }),
            styles.footerZone,
            styles.footerActions,
          ],
        }).children(
          Button(h, {
            label: "Back",
            props: { disabled: previous === undefined },
            onPress: Message.PressedStep({ step: previous ?? step }),
          }),
          Button(h, {
            label: step === "review" ? "Create workspace" : "Next",
            variant: "primary",
            props: { type: "submit" },
          }),
        ),
      ),
    );

    return Form.Form(h, {
      onEmit: { Submitted: () => Message.SubmittedStep() },
      view: (form) =>
        form
          .root(h.form.class(stylex.props(styles.form).className ?? ""))
          .children(
            Layout(h, {
              contentWidth: 720,
              padding: 5,
              header,
              content: LayoutContent(h, { role: "main" })
                .key(step)
                .children(
                  VStack(h, { gap: 5 }).children(
                    VStack(h, { gap: 1 }).children(
                      Heading(h, { level: 2, xstyle: styles.stepHeading })
                        .ref(StepHeading)
                        .attr("tabindex", "-1")
                        .children(heading),
                      Text(h, {
                        type: "supporting",
                        color: "secondary",
                      }).children(description),
                    ),
                    STEP_VIEWS[step](h, model, (field) =>
                      isAttempted ? errors[field] : undefined,
                    ),
                  ),
                ),
              footer,
            }),
          ),
    });
  },
});
