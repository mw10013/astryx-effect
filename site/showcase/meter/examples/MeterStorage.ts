import { Meter } from "astryx-effect/Meter.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";

export const MeterStorage = <M>(h: Html.H<M>) =>
  VStack(h, { width: 320 }).children(
    Meter(h, {
      label: "Storage",
      hasValueLabel: true,
      marks: [{ value: 5, label: "Free plan, 5 GB" }],
      props: { value: 12, max: 16, valueText: "12 of 16 GB" },
    }),
  );
