import { Button } from "astryx-effect/Button.ts";
import { svg } from "astryx-effect/glyph.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { Text } from "astryx-effect/Text.ts";
import { Toolbar } from "astryx-effect/Toolbar.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import {
  ChevronLeft as ChevronLeftSvg,
  Share as ShareSvg,
} from "lucide-static";

const ChevronLeft = svg(ChevronLeftSvg);
const Share = svg(ShareSvg);

export const ToolbarThreeLanes = Html.component({
  name: "ToolbarThreeLanes",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    VStack(h, { width: 480 }).children(
      Toolbar(h, {
        label: "Document",
        variant: "section",
        dividers: ["bottom"],
        props: {
          items: [{ value: "back" }, { value: "share" }, { value: "publish" }],
        },
        startContent: (toolbar) =>
          Button(h, {
            label: "Back",
            variant: "ghost",
            isIconOnly: true,
            icon: Icon(h, { icon: ChevronLeft }),
            element: toolbar.button({ element: h.button, value: "back" }),
          }),
        centerContent: () =>
          Text(h, { type: "label", weight: "semibold" }).children(
            "Quarterly report",
          ),
        endContent: (toolbar) => [
          Button(h, {
            label: "Share",
            variant: "ghost",
            isIconOnly: true,
            icon: Icon(h, { icon: Share }),
            element: toolbar.button({ element: h.button, value: "share" }),
          }),
          Button(h, {
            label: "Publish",
            variant: "primary",
            element: toolbar.button({ element: h.button, value: "publish" }),
          }),
        ],
      }),
    ),
});
