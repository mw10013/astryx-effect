import { Stepper } from "astryx-effect/Stepper.ts";
import type * as Html from "effect/ui/html/Html";

export const StepperBasic = <M>(h: Html.H<M>) =>
  Stepper(h, { label: "Setup", activeStep: 1 }, [
    { label: "Account" },
    { label: "Profile" },
    { label: "Review" },
  ]);
