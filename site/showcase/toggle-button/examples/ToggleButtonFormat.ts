import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { Text } from "astryx-effect/Text.ts";
import { ToggleButton } from "astryx-effect/ToggleButton.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import { Bold, Italic, Underline } from "lucide";

const Format = Schema.Literals(["bold", "italic", "underline"]);

const ToggleButtonFormatMessage = UiSchema.TaggedEnum({
  Toggled: { format: Format, pressed: Schema.Boolean },
});

const ICONS = { bold: Bold, italic: Italic, underline: Underline };
const LABELS = { bold: "Bold", italic: "Italic", underline: "Underline" };

export const ToggleButtonFormat = Html.component({
  name: "ToggleButtonFormat",
  model: Schema.Struct({
    bold: Schema.Boolean,
    italic: Schema.Boolean,
    underline: Schema.Boolean,
  }),
  message: ToggleButtonFormatMessage,
}).make({
  init: () => ({ bold: true, italic: false, underline: false }),
  update: ($, { format, pressed }) => ({ ...$.model, [format]: pressed }),
  view: (h, model) => {
    const on = Format.literals.filter((format) => model[format]);
    return VStack(h, { gap: 3 }).children(
      HStack(h, { gap: 1 }).children(
        Format.literals.map((format) =>
          ToggleButton(h, {
            label: LABELS[format],
            icon: Icon(h, { icon: ICONS[format] }),
            isIconOnly: true,
            props: { pressed: model[format] },
            onToggle: ({ pressed }) =>
              ToggleButtonFormatMessage.Toggled({ format, pressed }),
          }),
        ),
      ),
      Text(h, { type: "supporting" }).children(
        on.length === 0
          ? "Plain text"
          : on.map((format) => LABELS[format]).join(", "),
      ),
    );
  },
});
