import { svg } from "astryx-effect/glyph.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { SegmentedControl } from "astryx-effect/SegmentedControl.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import {
  Monitor as MonitorSvg,
  Moon as MoonSvg,
  Sun as SunSvg,
} from "lucide-static";

const Monitor = svg(MonitorSvg);
const Moon = svg(MoonSvg);
const Sun = svg(SunSvg);

const SegmentedControlIconsMessage = UiSchema.TaggedEnum({
  PickedTheme: { value: Schema.String },
});

export const SegmentedControlIcons = Html.component({
  name: "SegmentedControlIcons",
  model: Schema.Struct({ theme: Schema.String }),
  message: SegmentedControlIconsMessage,
}).make({
  init: () => ({ theme: "system" }),
  update: ($, { value }) => $.evolve({ theme: () => value }),
  view: (h, model) =>
    VStack(h, { gap: 4, hAlign: "center" }).children(
      SegmentedControl(
        h,
        {
          key: "labelled",
          label: "Theme",
          props: { value: model.theme },
          onEmit: {
            Picked: ({ value }) =>
              SegmentedControlIconsMessage.PickedTheme({ value }),
          },
        },
        [
          { value: "light", label: "Light", icon: Icon(h, { icon: Sun }) },
          { value: "dark", label: "Dark", icon: Icon(h, { icon: Moon }) },
          {
            value: "system",
            label: "System",
            icon: Icon(h, { icon: Monitor }),
          },
        ],
      ),
      SegmentedControl(
        h,
        {
          key: "icon-only",
          label: "Theme, icons only",
          props: { value: model.theme },
          onEmit: {
            Picked: ({ value }) =>
              SegmentedControlIconsMessage.PickedTheme({ value }),
          },
        },
        [
          {
            value: "light",
            label: "Light",
            isLabelHidden: true,
            icon: Icon(h, { icon: Sun }),
          },
          {
            value: "dark",
            label: "Dark",
            isLabelHidden: true,
            icon: Icon(h, { icon: Moon }),
          },
          {
            value: "system",
            label: "System",
            isLabelHidden: true,
            icon: Icon(h, { icon: Monitor }),
          },
        ],
      ),
    ),
});
