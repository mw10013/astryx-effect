import { Stepper } from "astryx-effect/Stepper.ts";
import { Text } from "astryx-effect/Text.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const STEPS = [
  {
    label: "Connect a repository",
    description: "GitHub or GitLab",
    body: "Pick the repository to deploy from.",
  },
  {
    label: "Set the build command",
    description: "Read from package.json",
    body: "Keep the command we found, or write your own.",
  },
  {
    label: "Deploy",
    description: "Takes about a minute",
    body: "Push the first build to a preview address.",
  },
];

const StepperVerticalMessage = UiSchema.TaggedEnum({
  PressedStep: { step: Schema.Number },
});

export const StepperVertical = Html.component({
  name: "StepperVertical",
  model: Schema.Struct({ activeStep: Schema.Number }),
  message: StepperVerticalMessage,
}).make({
  init: () => ({ activeStep: 0 }),
  update: {
    PressedStep: ($, { step }) => $.evolve({ activeStep: step }),
  },
  view: (h, { activeStep }) =>
    Stepper(
      h,
      {
        label: "Deployment",
        orientation: "vertical",
        activeStep,
        onStepPress: (step) => StepperVerticalMessage.PressedStep({ step }),
      },
      STEPS.map(({ label, description, body }, index) => ({
        label,
        description,
        children: index === activeStep && Text(h).children(body),
      })),
    ),
});
