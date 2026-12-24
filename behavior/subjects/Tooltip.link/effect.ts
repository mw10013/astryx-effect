import { Button } from "#astryx-effect/Button.ts";
import { Tooltip } from "#astryx-effect/Tooltip.ts";
import type { DrawField } from "#behavior/effect.ts";

import { HELP } from "./subject.ts";

export const draw: DrawField = (h) =>
  Tooltip(h, {
    key: "guide",
    content: HELP,
    view: (tooltip) =>
      Button(h, { label: "Guide", href: "/guide", tooltip: tooltip.trigger }),
  });
