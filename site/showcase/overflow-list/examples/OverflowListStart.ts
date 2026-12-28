import { Badge } from "astryx-effect/Badge.ts";
import { OverflowList } from "astryx-effect/OverflowList.ts";
import { Text } from "astryx-effect/Text.ts";
import type * as Html from "effect/ui/html/Html";

const STEPS = ["Draft", "Review", "Approved", "Scheduled", "Published"];

export const OverflowListStart = <M>(h: Html.H<M>) =>
  OverflowList(
    h,
    {
      collapseFrom: "start",
      maxVisibleItems: 3,
      overflowRenderer: (hidden) =>
        Text(h, { type: "supporting" }).children(
          `${String(hidden.length)} earlier`,
        ),
    },
    STEPS.map((step) => ({
      value: step,
      content: Badge(h, {
        label: step,
        variant: step === "Published" ? "success" : "neutral",
      }),
    })),
  );
