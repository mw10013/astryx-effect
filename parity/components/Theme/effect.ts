import { neutralTheme } from "@astryxdesign/theme-neutral/built";

import { Button } from "#astryx-effect/Button.ts";
import { Card } from "#astryx-effect/Card.ts";
import { CheckboxInput } from "#astryx-effect/CheckboxInput.ts";
import { Icon } from "#astryx-effect/Icon.ts";
import { neutralIcons } from "#astryx-effect/neutralIcons.ts";
import { RadioList } from "#astryx-effect/RadioList.ts";
import { Text } from "#astryx-effect/Text.ts";
import {
  builtTheme,
  defineTheme,
  type Indicator,
  Theme,
} from "#astryx-effect/Theme.ts";
import type { Renderers } from "#parity/effect.ts";
import { ICONS } from "#parity/shared/icons.ts";

import { harbor, plain } from "./cases.ts";

const mark: Indicator = (h, { state }) =>
  h.span.attr("aria-hidden", "true").children(state === "checked" ? "◆" : "◇");

const neutral = builtTheme(neutralTheme, {
  icons: ICONS === "marker" ? undefined : neutralIcons,
});

const THEMES = {
  neutral,
  harbor: defineTheme({
    ...harbor,
    indicators: { checkbox: mark, radio: mark },
    icons: {
      close: {
        attrs: { viewBox: "0 0 10 10", fill: "currentColor" },
        nodes: [["path", { d: "M5 0 10 5 5 10 0 5Z" }]],
      },
    },
  }),
  plain: defineTheme(plain),
};

// The page mounts with `head: false`, so it adds the stylesheets itself.
if (typeof document !== "undefined") {
  for (const { css } of [THEMES.harbor, THEMES.plain]) {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(css?.() ?? "");
    document.adoptedStyleSheets.push(sheet);
  }
}

export const renderers: Renderers = {
  Theme: (h, { props }) =>
    Theme(h, {
      theme: neutral,
      mode: "dark",
      view: (outer) =>
        Theme(outer, {
          theme: THEMES[props.theme],
          mode: props.mode,
          view: (inner) =>
            Card(inner).children(
              Text(inner, {
                type: "parityBanner",
                color: "parityTide",
                display: "block",
              }).children("Harbor tour"),
              Text(inner, { display: "block" }).children(
                "Boats leave on the hour.",
              ),
              "Text with no component around it.",
              CheckboxInput(inner, {
                label: "Life vest",
                props: { checked: true },
              }),
              RadioList(inner, { label: "Deck", props: { value: "upper" } }, [
                { label: "Upper", value: "upper" },
                { label: "Lower", value: "lower" },
              ]),
              Icon(inner, { icon: "close", color: "accent" }),
              Button(inner, { label: "Book", variant: "primary" }),
            ),
        }),
    }),
};
