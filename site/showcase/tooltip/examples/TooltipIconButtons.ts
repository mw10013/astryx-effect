import { svg } from "astryx-effect/glyph.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { IconButton } from "astryx-effect/IconButton.ts";
import { Tooltip } from "astryx-effect/Tooltip.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import {
  Copy as CopySvg,
  Download as DownloadSvg,
  Trash2 as Trash2Svg,
} from "lucide-static";

const Copy = svg(CopySvg);
const Download = svg(DownloadSvg);
const Trash2 = svg(Trash2Svg);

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
