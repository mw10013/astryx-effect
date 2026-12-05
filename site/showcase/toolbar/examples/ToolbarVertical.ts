import { Button } from "astryx-effect/Button.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { Toolbar } from "astryx-effect/Toolbar.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import { Bold, Italic, Strikethrough, Underline } from "lucide";

const STYLES = [
  { value: "bold", label: "Bold", icon: Bold },
  { value: "italic", label: "Italic", icon: Italic },
  { value: "underline", label: "Underline", icon: Underline },
  { value: "strikethrough", label: "Strikethrough", icon: Strikethrough },
] as const;

export const ToolbarVertical = Html.component({
  name: "ToolbarVertical",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    Toolbar(h, {
      label: "Text style",
      size: "sm",
      variant: "muted",
      props: {
        orientation: "vertical",
        items: STYLES.map(({ value }) => ({
          value,
          disabled: value === "strikethrough",
        })),
      },
      startContent: (toolbar) =>
        VStack(h, { gap: 1 }).children(
          STYLES.map(({ value, label, icon }) =>
            Button(h, {
              label,
              size: "sm",
              variant: "ghost",
              isIconOnly: true,
              icon: Icon(h, { icon }),
              element: toolbar.button({ element: h.button, value }),
            }),
          ),
        ),
    }),
});
