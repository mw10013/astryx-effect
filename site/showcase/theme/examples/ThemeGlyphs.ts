import { CheckboxInput } from "astryx-effect/CheckboxInput.ts";
import { svg } from "astryx-effect/glyph.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { RadioList } from "astryx-effect/RadioList.ts";
import { Text } from "astryx-effect/Text.ts";
import { defineTheme, type Indicator, Theme } from "astryx-effect/Theme.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

declare module "@astryxdesign/core/Icon" {
  interface IconVariantMap {
    readonly filled: true;
  }
}

const outline = svg(
  `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 2 18 10 10 18 2 10Z"/></svg>`,
);
const filled = svg(
  `<svg viewBox="0 0 20 20" fill="currentColor"><path d="M10 1 19 10 10 19 1 10Z"/></svg>`,
);

const diamond: Indicator = (h, { state }) =>
  h.span.attr("aria-hidden", "true").children(state === "checked" ? "◆" : "◇");

const diamonds = defineTheme({
  name: "diamonds",
  color: { accent: "#7C3AED" },
  iconVariants: ["filled"],
  icons: {
    info: ({ variant }) => (variant === "filled" ? filled : outline),
  },
  indicators: { checkbox: diamond, radio: diamond },
});

const ThemeGlyphsMessage = UiSchema.TaggedEnum({
  Toggled: { checked: Schema.Boolean },
  Picked: { value: Schema.String },
});

export const ThemeGlyphs = Html.component({
  name: "ThemeGlyphs",
  model: Schema.Struct({ gift: Schema.Boolean, cut: Schema.String }),
  message: ThemeGlyphsMessage,
}).make({
  init: () => ({ gift: true, cut: "round" }),
  update: {
    Toggled: ($, { checked }) => $.evolve({ gift: () => checked }),
    Picked: ($, { value }) => $.evolve({ cut: () => value }),
  },
  view: (h, model) =>
    Theme(h, {
      theme: diamonds,
      view: (own) =>
        VStack(own, { gap: 4 }).children(
          HStack(own, { gap: 2, vAlign: "center" }).children(
            Icon(own, { icon: "info", color: "accent" }),
            Icon(own, { icon: "info", variant: "filled", color: "accent" }),
            Text(own).children("One name, two variants"),
          ),
          CheckboxInput(own, {
            label: "Gift box",
            props: { checked: model.gift },
            onEmit: {
              Toggled: ({ checked }) => ThemeGlyphsMessage.Toggled({ checked }),
            },
          }),
          RadioList(
            own,
            {
              label: "Cut",
              props: { value: model.cut },
              onEmit: {
                Picked: ({ value }) => ThemeGlyphsMessage.Picked({ value }),
              },
            },
            [
              { value: "round", label: "Round" },
              { value: "oval", label: "Oval" },
            ],
          ),
        ),
    }),
});
