import { Button } from "astryx-effect/Button.ts";
import { svg } from "astryx-effect/glyph.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { Text } from "astryx-effect/Text.ts";
import { Toolbar } from "astryx-effect/Toolbar.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";
import {
  ChevronLeft as ChevronLeftSvg,
  Share as ShareSvg,
} from "lucide-static";

const ChevronLeft = svg(ChevronLeftSvg);
const Share = svg(ShareSvg);

export const ToolbarThreeLanes = <M>(h: Html.H<M>) =>
  VStack(h, { width: 480 }).children(
    Toolbar(h, {
      label: "Document",
      size: "sm",
      width: "100%",
      padding: 2,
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
          size: toolbar.size,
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
          size: toolbar.size,
          element: toolbar.button({ element: h.button, value: "share" }),
        }),
        Button(h, {
          label: "Publish",
          variant: "primary",
          size: toolbar.size,
          element: toolbar.button({ element: h.button, value: "publish" }),
        }),
      ],
    }),
  );
