// Copyright (c) Meta Platforms, Inc. and affiliates.

import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";

import { Button } from "./Button.ts";
import { Icon } from "./Icon.ts";
import { elementOf, withStyleX, withThemeProps } from "./internal.ts";

// Copied from Astryx 0.7.35 `Field/InputClearButton.tsx`, without its
// pointer-only hit area.
const clearStyles = stylex.create({
  button: {
    height: "20px",
    flexShrink: 0,
  },
  // Gives the glyph back the pointer events that Button's icon box drops, for
  // a theme's hover on it.
  glyphPointer: {
    display: "contents",
    pointerEvents: "auto",
  },
});

/** Astryx's clear button: a small ghost button with the `close` glyph. */
export const clearButton = <M>(
  h: Html.H<M>,
  label: string,
  element: Parameters<typeof Button<M>>[1]["element"] & object,
) =>
  Button(h, {
    label,
    variant: "ghost",
    size: "sm",
    isIconOnly: true,
    icon: withStyleX(elementOf(h, "span"), clearStyles.glyphPointer).children(
      withThemeProps(
        Icon(h, { icon: "close", color: "secondary", size: "sm" }),
        "input-clear-icon",
        {},
      ),
    ),
    // Without a type it would be the form's first submit button, which Enter
    // in any of the form's fields presses.
    element: withThemeProps(
      element.attr("type", "button"),
      "input-clear-button",
      {},
    ),
    xstyle: clearStyles.button,
  });
