import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { IconButton } from "astryx-effect/IconButton.ts";
import { Tooltip } from "astryx-effect/Tooltip.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import { Copy, Download, Trash2 } from "lucide";

const actions = [
  { label: "Copy", icon: Copy },
  { label: "Download", icon: Download },
  { label: "Move to Trash", icon: Trash2 },
];

export const TooltipIconButtons = Html.component({
  name: "TooltipIconButtons",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    HStack(h, { gap: 1 }).children(
      actions.map(({ label, icon }) =>
        Tooltip(h, {
          key: label,
          content: label,
          view: (tooltip) =>
            IconButton(h, {
              label,
              variant: "ghost",
              icon: Icon(h, { icon }),
              tooltip: tooltip.trigger,
            }),
        }),
      ),
    ),
});
