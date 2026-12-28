import * as stylex from "@stylexjs/stylex";
import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Stepper } from "astryx-effect/Stepper.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const styles = stylex.create({
  resizable: { resize: "horizontal", overflow: "hidden", minWidth: 240 },
});

const STEPS = [
  { label: "Cart" },
  { label: "Shipping" },
  { label: "Payment" },
  { label: "Review" },
];

const StepperPressableMessage = UiSchema.TaggedEnum({
  PressedStep: { step: Schema.Number },
});

export const StepperPressable = Html.component({
  name: "StepperPressable",
  model: Schema.Struct({ activeStep: Schema.Number }),
  message: StepperPressableMessage,
}).make({
  init: () => ({ activeStep: 1 }),
  update: {
    PressedStep: ($, { step }) => $.evolve({ activeStep: step }),
  },
  view: (h, { activeStep }) => {
    const goTo = (step: number) =>
      StepperPressableMessage.PressedStep({ step });
    return Card(h, {
      width: 560,
      maxWidth: "100%",
      xstyle: styles.resizable,
    }).children(
      VStack(h, { gap: 4 }).children(
        Stepper(h, { label: "Checkout", activeStep, onStepPress: goTo }, STEPS),
        HStack(h, { gap: 2, hAlign: "end" }).children(
          Button(h, {
            label: "Back",
            props: {
              disabled: activeStep === 0,
              focusableWhenDisabled: true,
            },
            onPress: goTo(activeStep - 1),
          }),
          Button(h, {
            label: "Continue",
            variant: "primary",
            props: {
              disabled: activeStep === STEPS.length - 1,
              focusableWhenDisabled: true,
            },
            onPress: goTo(activeStep + 1),
          }),
        ),
      ),
    );
  },
});
