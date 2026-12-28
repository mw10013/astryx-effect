import { Tooltip } from "astryx-effect/Tooltip.ts";
import type * as Html from "effect/ui/html/Html";

export const TooltipTap = <M>(h: Html.H<M>) =>
  Tooltip(h, {
    content: "The median of twelve runs",
    touchTrigger: "tap",
    hasHoverIndication: true,
    props: { describesTrigger: true },
    view: (tooltip) =>
      tooltip
        .trigger(h.button)
        .style({
          background: "none",
          border: "none",
          padding: "0",
          font: "inherit",
          color: "inherit",
        })
        .children("42 ms"),
  });
