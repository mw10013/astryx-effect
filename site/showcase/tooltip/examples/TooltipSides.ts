import { Button } from "astryx-effect/Button.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Tooltip } from "astryx-effect/Tooltip.ts";
import type * as Html from "effect/ui/html/Html";

const sides = ["top", "bottom", "left", "right"] as const;

export const TooltipSides = <M>(h: Html.H<M>) =>
  HStack(h, { gap: 2, wrap: "wrap" }).children(
    sides.map((side) =>
      Tooltip(h, {
        key: side,
        content: `Shown on the ${side}`,
        props: { side, describesTrigger: true },
        view: (tooltip) =>
          Button(h, {
            label: side,
            variant: "secondary",
            tooltip: tooltip.trigger,
          }),
      }),
    ),
  );
