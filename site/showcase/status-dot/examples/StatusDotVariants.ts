import { HStack } from "astryx-effect/HStack.ts";
import { StatusDot } from "astryx-effect/StatusDot.ts";
import { Text } from "astryx-effect/Text.ts";
import type * as Html from "effect/ui/html/Html";

const VARIANTS = [
  { variant: "success", label: "Online", isPulsing: false },
  { variant: "warning", label: "Degraded", isPulsing: true },
  { variant: "error", label: "Offline", isPulsing: false },
  { variant: "accent", label: "Deploying", isPulsing: true },
  { variant: "neutral", label: "Idle", isPulsing: false },
] as const;

export const StatusDotVariants = <M>(h: Html.H<M>) =>
  HStack(h, { gap: 5, wrap: "wrap", hAlign: "center" }).children(
    ...VARIANTS.map(({ variant, label, isPulsing }) =>
      HStack(h, { gap: 2, vAlign: "center" }).children(
        StatusDot(h, { variant, label, isPulsing, tooltip: label }),
        Text(h).attr("aria-hidden", "true").children(label),
      ),
    ),
  );
