import { Banner } from "astryx-effect/Banner.ts";
import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { Center } from "astryx-effect/Center.ts";
import { CheckboxInput } from "astryx-effect/CheckboxInput.ts";
import { Divider } from "astryx-effect/Divider.ts";
import { svg } from "astryx-effect/glyph.ts";
import { Grid } from "astryx-effect/Grid.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { Link } from "astryx-effect/Link.ts";
import { makeRadioList } from "astryx-effect/RadioList.ts";
import { Section } from "astryx-effect/Section.ts";
import { Selector } from "astryx-effect/Selector.ts";
import { Text } from "astryx-effect/Text.ts";
import { TextArea } from "astryx-effect/TextArea.ts";
import { TextInput } from "astryx-effect/TextInput.ts";
import { Token } from "astryx-effect/Token.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as Select from "effect/ui/kit/Select";
import * as UiSchema from "effect/ui/UiSchema";
import {
  Hand as HandSvg,
  Rocket as RocketSvg,
  SlidersHorizontal as SlidersHorizontalSvg,
} from "lucide-static";

const Hand = svg(HandSvg);
const Rocket = svg(RocketSvg);
const SlidersHorizontal = svg(SlidersHorizontalSvg);

const CampaignGoal = Schema.Literals([
  "Brand Awareness",
  "Product Sampling",
  "Product Launch",
  "Event Promotion",
  "Retail / In-Store",
  "Trade Show",
  "Influencer Activation",
  "Community Building",
  "Seasonal Campaign",
  "Other",
]);

const options = (labels: readonly string[]) =>
  labels.map((label) => ({ value: label, label }));

const LAUNCH_OPTIONS = options([
  "Within 30 days",
  "1–3 months",
  "3–6 months",
  "6–12 months",
  "12+ months",
]);

const BUDGET_OPTIONS = options([
  "Under $5K/mo",
  "$5K–$15K/mo",
  "$15K–$50K/mo",
  "$50K–$100K/mo",
  "$100K+/mo",
]);

const HearAboutUs = Schema.Literals([
  "social",
  "word-of-mouth",
  "search",
  "event",
  "other",
]);

const HearAboutUsList = makeRadioList({ value: HearAboutUs });

const WHY_US = [
  {
    icon: Rocket,
    title: "We move fast for you",
    description: "We cut through the noise and get straight to the work.",
  },
  {
    icon: SlidersHorizontal,
    title: "We build around you",
    description: "We tailor everything to what you're trying to achieve.",
  },
  {
    icon: Hand,
    title: "We show up for you",
    description: "A dedicated team that knows your brand and wants to win.",
  },
];

/** The text fields the form requires, by their Model key. */
const DetailField = Schema.Literals(["fullName", "email", "company", "phone"]);

type DetailField = typeof DetailField.Type;

const DETAIL_FIELDS: readonly {
  readonly field: DetailField;
  readonly label: string;
  readonly placeholder: string;
}[] = [
  { field: "fullName", label: "Full Name", placeholder: "Full Name" },
  { field: "email", label: "Email", placeholder: "you@company.com" },
  { field: "company", label: "Company", placeholder: "Company" },
  { field: "phone", label: "Phone", placeholder: "Phone number" },
];

const ContactFormMessage = UiSchema.TaggedEnum({
  ChangedDetail: { field: DetailField, value: Schema.String },
  PressedGoal: { goal: CampaignGoal },
  PickedTimeline: { value: Select.SelectValue },
  PickedBudget: { value: Select.SelectValue },
  PickedHearAboutUs: { value: HearAboutUs },
  ChangedMessage: { value: Schema.String },
  ToggledDecider: { checked: Schema.Boolean },
  PressedSubmit: {},
});

export const ContactForm = Html.component({
  name: "ContactForm",
  model: Schema.Struct({
    fullName: Schema.String,
    email: Schema.String,
    company: Schema.String,
    phone: Schema.String,
    goals: Schema.Array(CampaignGoal),
    timeline: Select.SelectValue,
    budget: Select.SelectValue,
    message: Schema.String,
    hearAboutUs: Schema.NullOr(HearAboutUs),
    isDecider: Schema.Boolean,
    submitted: Schema.Boolean,
  }),
  message: ContactFormMessage,
}).make({
  init: () => ({
    fullName: "",
    email: "",
    company: "",
    phone: "",
    goals: [],
    timeline: null,
    budget: null,
    message: "",
    hearAboutUs: null,
    isDecider: false,
    submitted: false,
  }),
  update: ($, message) => {
    switch (message._tag) {
      case "ChangedDetail": {
        return { ...$.model, [message.field]: message.value };
      }
      case "PressedGoal": {
        return $.evolve({
          goals: (goals) =>
            goals.includes(message.goal)
              ? goals.filter((goal) => goal !== message.goal)
              : [...goals, message.goal],
        });
      }
      case "PickedTimeline": {
        return $.evolve({ timeline: () => message.value });
      }
      case "PickedBudget": {
        return $.evolve({ budget: () => message.value });
      }
      case "PickedHearAboutUs": {
        return $.evolve({ hearAboutUs: () => message.value });
      }
      case "ChangedMessage": {
        return $.evolve({ message: () => message.value });
      }
      case "ToggledDecider": {
        return $.evolve({ isDecider: () => message.checked });
      }
      case "PressedSubmit": {
        return $.evolve({ submitted: () => true });
      }
    }
  },
  view: (h, model) => {
    // Errors show once Submit is pressed, and clear as each field is filled.
    const isMissing = {
      detail: (field: DetailField) =>
        model.submitted && model[field].trim() === "",
      goals: model.submitted && model.goals.length === 0,
      timeline: model.submitted && model.timeline === null,
      budget: model.submitted && model.budget === null,
    };
    return Center(h, { axis: "horizontal" })
      .attr("role", "main")
      .children(
        VStack(h, { hAlign: "center", width: "100%" }).children(
          Section(
            h,
            {
              width: "100%",
              maxWidth: 800,
              padding: 6,
              paddingBlock: 10,
              variant: "section",
            },
            VStack(h, { gap: 6 }).children(
              VStack(h, { gap: 2, hAlign: "center" }).children(
                Text(h, {
                  as: "h1",
                  type: "display-1",
                  weight: "bold",
                }).children("Let's work together"),
                Text(h, { type: "body", color: "secondary" }).children(
                  "Tell us a bit about what you're working on — we'd love to help.",
                ),
              ),
              VStack(h, { gap: 5 }).children(
                Grid(h, { columns: { minWidth: 200 }, gap: 4 }).children(
                  WHY_US.map((item) =>
                    Card(h).children(
                      VStack(h, { gap: 3 }).children(
                        Icon(h, {
                          icon: item.icon,
                          size: "lg",
                          color: "accent",
                        }),
                        VStack(h, { gap: 1 }).children(
                          Text(h, { type: "body", weight: "bold" }).children(
                            item.title,
                          ),
                          Text(h, {
                            type: "supporting",
                            color: "secondary",
                          }).children(item.description),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
              VStack(h, { gap: 5 }).children(
                [DETAIL_FIELDS.slice(0, 2), DETAIL_FIELDS.slice(2)].map((row) =>
                  Grid(h, { columns: { minWidth: 260 }, gap: 4 }).children(
                    row.map(({ field, label, placeholder }) =>
                      TextInput(h, {
                        key: field,
                        label,
                        placeholder,
                        props: {
                          value: model[field],
                          invalid: isMissing.detail(field),
                        },
                        error: "Required",
                        onUpdate: ({ value }) =>
                          ContactFormMessage.ChangedDetail({ field, value }),
                      }),
                    ),
                  ),
                ),
              ),
              Divider(h),
              VStack(h, { gap: 5 }).children(
                VStack(h, { gap: 2 }).children(
                  Text(h, { type: "label", color: "secondary" }).children(
                    "What are you going for?",
                  ),
                  HStack(h, { gap: 2, wrap: "wrap" }).children(
                    CampaignGoal.literals.map((goal) =>
                      Token(h, {
                        label: goal,
                        color: model.goals.includes(goal) ? "blue" : "default",
                        onPress: ContactFormMessage.PressedGoal({ goal }),
                      }),
                    ),
                  ),
                  isMissing.goals
                    ? Banner(h, { status: "error", title: "Pick at least one" })
                    : null,
                ),
                Selector(h, {
                  key: "timeline",
                  label: "When are you thinking?",
                  props: {
                    items: LAUNCH_OPTIONS,
                    value: model.timeline,
                    placeholder: "When are you thinking of launching?",
                    invalid: isMissing.timeline,
                  },
                  error: "Required",
                  onEmit: {
                    Picked: ({ value }) =>
                      ContactFormMessage.PickedTimeline({ value }),
                  },
                }),
                Selector(h, {
                  key: "budget",
                  label: "Ballpark budget?",
                  props: {
                    items: BUDGET_OPTIONS,
                    value: model.budget,
                    placeholder: "What's your rough monthly budget?",
                    invalid: isMissing.budget,
                  },
                  error: "Required",
                  onEmit: {
                    Picked: ({ value }) =>
                      ContactFormMessage.PickedBudget({ value }),
                  },
                }),
                HearAboutUsList(
                  h,
                  {
                    key: "hear-about-us",
                    label: "How did you hear about us?",
                    props: { value: model.hearAboutUs },
                    onEmit: {
                      Picked: ({ value }) =>
                        ContactFormMessage.PickedHearAboutUs({ value }),
                    },
                  },
                  [
                    { label: "Social media", value: "social" },
                    { label: "Word of mouth", value: "word-of-mouth" },
                    { label: "Search engine", value: "search" },
                    { label: "Event or conference", value: "event" },
                    { label: "Other", value: "other" },
                  ],
                ),
                TextArea(h, {
                  key: "message",
                  label: "Anything else?",
                  placeholder: "Tell us whatever else is on your mind...",
                  props: { value: model.message },
                  onUpdate: ({ value }) =>
                    ContactFormMessage.ChangedMessage({ value }),
                }),
                CheckboxInput(h, {
                  key: "decider",
                  label: "I'm a budget decision-maker",
                  props: { checked: model.isDecider },
                  onEmit: {
                    Toggled: ({ checked }) =>
                      ContactFormMessage.ToggledDecider({ checked }),
                  },
                }),
              ),
              VStack(h, { gap: 3 }).children(
                Button(h, {
                  label: "Submit",
                  variant: "primary",
                  size: "lg",
                  onPress: ContactFormMessage.PressedSubmit(),
                }),
                HStack(h, { gap: 1, hAlign: "center" }).children(
                  Text(h, { type: "supporting", color: "secondary" }).children(
                    "By submitting you agree to our ",
                    Link(
                      h,
                      { href: "#", type: "supporting" },
                      "Privacy Policy",
                    ),
                    ".",
                  ),
                ),
              ),
            ),
          ),
        ),
      );
  },
});
