import { radiusVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { AspectRatio } from "astryx-effect/AspectRatio.ts";
import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { Center } from "astryx-effect/Center.ts";
import { Divider } from "astryx-effect/Divider.ts";
import { Grid } from "astryx-effect/Grid.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Link } from "astryx-effect/Link.ts";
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

const ILLUSTRATION_URL =
  "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20400%20300%22%20preserveAspectRatio%3D%22xMidYMid%20slice%22%3E%3Crect%20width%3D%22400%22%20height%3D%22300%22%20fill%3D%22%23808080%22%20fill-opacity%3D%220.12%22%2F%3E%3Cg%20transform%3D%22translate%28200%20150%29%22%20fill%3D%22none%22%20stroke%3D%22%23808080%22%20stroke-opacity%3D%220.55%22%20stroke-width%3D%225%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Crect%20x%3D%22-44%22%20y%3D%22-44%22%20width%3D%2288%22%20height%3D%2288%22%20rx%3D%2216%22%2F%3E%3Ccircle%20cx%3D%2218%22%20cy%3D%22-18%22%20r%3D%222.5%22%20fill%3D%22%23808080%22%20fill-opacity%3D%220.55%22%20stroke%3D%22none%22%2F%3E%3Cpath%20d%3D%22M-34%2030%20L-8%200%20L10%2018%20L20%208%20L34%2024%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E";

const InquiryReason = Schema.Literals([
  "New business",
  "General inquiry",
  "Press & media",
  "Partnerships",
  "Product feedback",
  "Technical support",
  "Other",
]);

const BUDGET_OPTIONS = [
  "Under $10k",
  "$10k – $50k",
  "$50k – $100k",
  "$100k – $500k",
  "$500k+",
  "Not sure yet",
].map((label) => ({ value: label, label }));

const CONTACT_COLUMNS = [
  { label: "General inquiries", email: "hello@company.com" },
  { label: "New business", email: "newbiz@company.com" },
  { label: "Press & partnerships", email: "press@company.com" },
];

// The picture fills the ratio box, cropped to its rounded corners.
const styles = stylex.create({
  illustration: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    borderRadius: radiusVars["--radius-container"],
    overflow: "hidden",
  },
});

/** The text fields, by their Model key. */
const TextField = Schema.Literals([
  "fullName",
  "email",
  "company",
  "jobTitle",
  "phone",
  "details",
]);

type TextField = typeof TextField.Type;

/** Flagged when empty once Submit is pressed. */
const REQUIRED_FIELDS: ReadonlySet<TextField> = new Set([
  "fullName",
  "email",
  "details",
]);

const FormTwoColumnMessage = UiSchema.TaggedEnum({
  ChangedText: { field: TextField, value: Schema.String },
  PressedInquiryReason: { reason: InquiryReason },
  PickedBudget: { value: Select.SelectValue },
  PressedSubmit: {},
});

export const FormTwoColumn = Html.component({
  name: "FormTwoColumn",
  model: Schema.Struct({
    fullName: Schema.String,
    email: Schema.String,
    company: Schema.String,
    jobTitle: Schema.String,
    phone: Schema.String,
    inquiryReason: Schema.NullOr(InquiryReason),
    budget: Select.SelectValue,
    details: Schema.String,
    submitted: Schema.Boolean,
  }),
  message: FormTwoColumnMessage,
}).make({
  init: () => ({
    fullName: "",
    email: "",
    company: "",
    jobTitle: "",
    phone: "",
    inquiryReason: null,
    budget: null,
    details: "",
    submitted: false,
  }),
  update: ($, message) => {
    switch (message._tag) {
      case "ChangedText": {
        return { ...$.model, [message.field]: message.value };
      }
      case "PressedInquiryReason": {
        return $.evolve({
          inquiryReason: (reason) =>
            reason === message.reason ? null : message.reason,
        });
      }
      case "PickedBudget": {
        return $.evolve({ budget: () => message.value });
      }
      case "PressedSubmit": {
        return $.evolve({ submitted: () => true });
      }
    }
  },
  view: (h, model) => {
    const isMissing = (field: TextField) =>
      model.submitted &&
      REQUIRED_FIELDS.has(field) &&
      model[field].trim() === "";
    const input = (field: TextField, label: string, placeholder: string) =>
      TextInput(h, {
        key: field,
        label,
        isLabelHidden: true,
        placeholder,
        props: { value: model[field], invalid: isMissing(field) },
        error: "Required",
        onUpdate: ({ value }) =>
          FormTwoColumnMessage.ChangedText({ field, value }),
      });
    return Center(h, { minHeight: "100%" })
      .attr("role", "main")
      .children(
        Section(
          h,
          {
            maxWidth: 1100,
            width: "100%",
            padding: 10,
            variant: "transparent",
          },
          VStack(h, { gap: 10 }).children(
            // Two columns; one below about 520px.
            Grid(h, {
              columns: { minWidth: 320 },
              align: "center",
              gap: 10,
            }).children(
              VStack(h, { gap: 6 }).children(
                VStack(h, { gap: 3 }).children(
                  Text(h, { type: "display-1", as: "h1" }).children(
                    "Let's work together",
                  ),
                  Text(h, { type: "body", color: "secondary" }).children(
                    "Tell us what you're working on and we'll help you figure out the best path forward.",
                  ),
                ),
                AspectRatio(
                  h,
                  { ratio: 4 / 3 },
                  h.img
                    .attr("src", ILLUSTRATION_URL)
                    .attr("alt", "Two people working at a desk")
                    .class(stylex.props(styles.illustration).className ?? ""),
                ),
              ),
              Card(h, { padding: 8 }).children(
                VStack(h, { gap: 4 }).children(
                  Text(h, { type: "label" }).children("Your details"),
                  input("fullName", "Full name", "Full name*"),
                  Grid(h, { columns: { minWidth: 180 }, gap: 3 }).children(
                    input("email", "Email", "Email*"),
                    input("company", "Company name", "Company name"),
                  ),
                  Grid(h, { columns: { minWidth: 180 }, gap: 3 }).children(
                    input("jobTitle", "Job title", "Job title"),
                    input("phone", "Phone number", "Phone number"),
                  ),
                  VStack(h, { gap: 2 }).children(
                    Text(h, { type: "label" }).children(
                      "What are you reaching out about?",
                    ),
                    HStack(h, { gap: 2, wrap: "wrap" }).children(
                      InquiryReason.literals.map((reason) =>
                        Token(h, {
                          label: reason,
                          color:
                            model.inquiryReason === reason ? "blue" : "default",
                          onPress: FormTwoColumnMessage.PressedInquiryReason({
                            reason,
                          }),
                        }),
                      ),
                    ),
                  ),
                  Selector(h, {
                    key: "budget",
                    label: "Budget range",
                    props: {
                      items: BUDGET_OPTIONS,
                      value: model.budget,
                      placeholder: "Select a budget range...",
                    },
                    onEmit: {
                      Picked: ({ value }) =>
                        FormTwoColumnMessage.PickedBudget({ value }),
                    },
                  }),
                  TextArea(h, {
                    key: "details",
                    label: "Project details",
                    isLabelHidden: true,
                    placeholder: "Project details*",
                    props: {
                      value: model.details,
                      invalid: isMissing("details"),
                    },
                    error: "Required",
                    onUpdate: ({ value }) =>
                      FormTwoColumnMessage.ChangedText({
                        field: "details",
                        value,
                      }),
                  }),
                  // Stretches the button to the card's width.
                  VStack(h, { hAlign: "stretch" }).children(
                    Button(h, {
                      label: "Let's connect",
                      variant: "primary",
                      onPress: FormTwoColumnMessage.PressedSubmit(),
                    }),
                  ),
                ),
              ),
            ),
            // The contact strip; stacks below about 440px.
            VStack(h, { gap: 6 }).children(
              Divider(h),
              Grid(h, {
                columns: { minWidth: 200, repeat: "fit" },
                gap: 6,
              }).children(
                CONTACT_COLUMNS.map((column) =>
                  VStack(h, { gap: 1, hAlign: "center" }).children(
                    Text(h, {
                      type: "supporting",
                      color: "secondary",
                    }).children(column.label),
                    Link(
                      h,
                      {
                        href: `mailto:${column.email}`,
                        type: "body",
                        size: "sm",
                      },
                      column.email,
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      );
  },
});
