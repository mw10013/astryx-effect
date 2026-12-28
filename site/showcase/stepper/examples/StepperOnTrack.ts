import { svg } from "astryx-effect/glyph.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { Stepper } from "astryx-effect/Stepper.ts";
import { Text } from "astryx-effect/Text.ts";
import type * as Html from "effect/ui/html/Html";
import { Rocket as RocketSvg } from "lucide-static";

const Rocket = svg(RocketSvg);

export const StepperOnTrack = <M>(h: Html.H<M>) => {
  const time = (at: string) => Text(h, { type: "supporting" }).children(at);
  return Stepper(
    h,
    {
      label: "Release",
      orientation: "vertical",
      indicatorPosition: "on-track",
      activeStep: 3,
    },
    [
      { label: "Build", status: "success", endContent: time("9:02") },
      {
        label: "Lint",
        description: "3 warnings",
        status: "warning",
        endContent: time("9:04"),
      },
      {
        label: "Browser tests",
        description: "1 of 48 failed",
        status: "error",
        endContent: time("9:11"),
      },
      { label: "Approval", description: "Waiting for a reviewer" },
      {
        label: "Release",
        indicator: Icon(h, { icon: Rocket, size: "sm" }),
        isDisabled: true,
      },
    ],
  );
};
