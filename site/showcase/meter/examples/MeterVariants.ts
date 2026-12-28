import { Meter } from "astryx-effect/Meter.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";

const BATTERIES = [
  { label: "Laptop", value: 92, variant: "success" },
  { label: "Phone", value: 58, variant: "accent" },
  { label: "Headphones", value: 24, variant: "warning" },
  { label: "Watch", value: 6, variant: "error" },
  { label: "Old tablet", value: 40, variant: "neutral" },
] as const;

export const MeterVariants = <M>(h: Html.H<M>) =>
  VStack(h, { gap: 4, width: 320 }).children(
    BATTERIES.map(({ label, value, variant }) =>
      Meter(h, {
        key: label,
        label,
        variant,
        isDisabled: label === "Watch",
        hasValueLabel: true,
        props: { value },
      }),
    ),
  );
