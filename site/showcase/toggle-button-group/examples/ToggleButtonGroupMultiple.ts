import { svg } from "astryx-effect/glyph.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { ToggleButtonGroup } from "astryx-effect/ToggleButtonGroup.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import {
  Italic as ItalicSvg,
  Strikethrough as StrikethroughSvg,
  Underline as UnderlineSvg,
} from "lucide-static";

const Italic = svg(ItalicSvg);
const Strikethrough = svg(StrikethroughSvg);
const Underline = svg(UnderlineSvg);

const ToggleButtonGroupMultipleMessage = UiSchema.TaggedEnum({
  ToggledFormat: { value: Schema.Array(Schema.String) },
});

export const ToggleButtonGroupMultiple = Html.component({
  name: "ToggleButtonGroupMultiple",
  model: Schema.Struct({ format: Schema.Array(Schema.String) }),
  message: ToggleButtonGroupMultipleMessage,
}).make({
  init: () => ({ format: ["italic"] }),
  update: ($, { value }) => $.evolve({ format: () => value }),
  view: (h, model) =>
    ToggleButtonGroup(
      h,
      {
        label: "Text format",
        props: { value: model.format, multiple: true },
        onEmit: {
          Toggled: ({ value }) =>
            ToggleButtonGroupMultipleMessage.ToggledFormat({ value }),
        },
      },
      [
        {
          value: "italic",
          label: "Italic",
          isIconOnly: true,
          icon: Icon(h, { icon: Italic }),
        },
        {
          value: "underline",
          label: "Underline",
          isIconOnly: true,
          icon: Icon(h, { icon: Underline }),
        },
        {
          value: "strikethrough",
          label: "Strikethrough",
          isIconOnly: true,
          icon: Icon(h, { icon: Strikethrough }),
        },
      ],
    ),
});
