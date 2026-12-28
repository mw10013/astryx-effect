import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Icon } from "@astryxdesign/core/Icon";
import type { IndicatorProps } from "@astryxdesign/core/Indicator";
import { RadioList, RadioListItem } from "@astryxdesign/core/RadioList";
import { Text } from "@astryxdesign/core/Text";
import { defineTheme, Theme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral/built";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";
import { ICONS } from "#parity/shared/icons.ts";

import { harbor, plain } from "./cases.ts";

const mark = ({ state }: IndicatorProps) =>
  createElement(
    "span",
    { "aria-hidden": true },
    state === "checked" ? "◆" : "◇",
  );

// Astryx's Theme registers its theme for the whole page, by name. With its
// icons, it would replace the marker glyph in every later case on the page.
const neutral =
  ICONS === "marker" ? { ...neutralTheme, icons: {} } : neutralTheme;

const THEMES = {
  neutral,
  harbor: defineTheme({
    ...harbor,
    indicators: { checkbox: mark, radio: mark },
    icons: {
      close: createElement(
        "svg",
        { viewBox: "0 0 10 10", fill: "currentColor" },
        createElement("path", { d: "M5 0 10 5 5 10 0 5Z" }),
      ),
    },
  }),
  plain: defineTheme(plain),
};

const panel = createElement(
  Card,
  null,
  createElement(
    loose(Text),
    { type: "parityBanner", color: "parityTide", display: "block" },
    "Harbor tour",
  ),
  createElement(loose(Text), { display: "block" }, "Boats leave on the hour."),
  "Text with no component around it.",
  createElement(CheckboxInput, {
    label: "Life vest",
    value: true,
    onChange: () => undefined,
  }),
  createElement(
    loose(RadioList),
    { label: "Deck", value: "upper", onChange: () => undefined },
    createElement(RadioListItem, { label: "Upper", value: "upper" }),
    createElement(RadioListItem, { label: "Lower", value: "lower" }),
  ),
  createElement(Icon, { icon: "close", color: "accent" }),
  createElement(Button, { label: "Book", variant: "primary" }),
);

export const renderers: Renderers = {
  // Astryx's first Theme writes its theme and mode to `<html>`. The page's own
  // go there, so the case's Theme is a nested one, as the port's is.
  Theme: ({ props }) =>
    createElement(Theme, {
      theme: neutral,
      mode: "dark",
      children: createElement(Theme, {
        theme: THEMES[props.theme],
        mode: props.mode ?? "system",
        children: panel,
      }),
    }),
};
