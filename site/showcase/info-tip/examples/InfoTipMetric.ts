import { HStack } from "astryx-effect/HStack.ts";
import { InfoTip } from "astryx-effect/InfoTip.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";

export const InfoTipMetric = <M>(h: Html.H<M>) =>
  VStack(h, { gap: 0.5 }).children(
    HStack(h, { gap: 0.5, vAlign: "center" }).children(
      Text(h, { type: "supporting", color: "secondary" }).children(
        "Sell-through",
      ),
      InfoTip(h, {
        content: "Units sold over units received, over the last 30 days.",
        label: "About this metric",
        size: "xsm",
      }),
    ),
    Text(h, { type: "display-2" }).children("72%"),
  );
