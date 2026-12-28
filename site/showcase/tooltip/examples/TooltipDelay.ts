import { Button } from "astryx-effect/Button.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Tooltip } from "astryx-effect/Tooltip.ts";
import type * as Html from "effect/ui/html/Html";

export const TooltipDelay = <M>(h: Html.H<M>) =>
  HStack(h, { gap: 2 }).children(
    Tooltip(h, {
      key: "default",
      content: "Opens after 600 ms",
      props: { describesTrigger: true },
      view: (tooltip) =>
        Button(h, {
          label: "Default delay",
          variant: "secondary",
          tooltip: tooltip.trigger,
        }),
    }),
    Tooltip(h, {
      key: "instant",
      isDefaultOpen: true,
      content: "Opens at once",
      props: { delay: 0, describesTrigger: true },
      view: (tooltip) =>
        Button(h, {
          label: "No delay",
          variant: "secondary",
          tooltip: tooltip.trigger,
        }),
    }),
  );
