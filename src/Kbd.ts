// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Kbd`, ported from Astryx 0.7.19 `Kbd/Kbd.tsx` and
 * `utils/isApplePlatform.ts`: a keyboard shortcut written as keys joined by
 * `+` (`"mod+k"`), drawn as one `<kbd>` per key in a group that assistive
 * tech reads as one image named by the whole shortcut. The styles, the key
 * glyphs and the English strings are copied, since Astryx keeps them
 * private.
 *
 * `mod` is Command on an Apple platform and Control elsewhere, and modifiers
 * draw as symbols there (⌘ ⌃ ⌥ ⇧). As Astryx does with
 * `useSyncExternalStore`, the page first renders the other platform's keys,
 * then the mounted shortcut reads the platform and redraws. That answer is
 * in its own Model, as Effect UI puts state nobody outside decides, so two
 * shortcuts under one parent each need a `key`.
 *
 * Left out: translations other than English.
 */

import {
  colorVars,
  fontWeightVars,
  radiusVars,
  spacingVars,
  typeScaleVars,
  typographyVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";

import {
  elementOf,
  type OmittedProps,
  sharedOmissions,
  withStyleX,
  withThemeProps,
} from "./internal.ts";

// Copied from Astryx 0.7.19 `Kbd/Kbd.tsx`.
const styles = stylex.create({
  wrapper: {
    display: "inline-flex",
    alignItems: "center",
    gap: spacingVars["--spacing-1"],
    flexShrink: 0,
  },
  kbd: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    minWidth: spacingVars["--spacing-5"],
    height: spacingVars["--spacing-5"],
    minHeight: "1lh",
    paddingInline: spacingVars["--spacing-1"],
    borderRadius: radiusVars["--radius-inner"],
    backgroundColor: colorVars["--color-neutral"],
    borderBottomWidth: "2px",
    borderBottomStyle: "solid",
    borderBottomColor: colorVars["--color-border-emphasized"],
    color: colorVars["--color-text-primary"],
    fontFamily: typographyVars["--font-family-body"],
    fontSize: typeScaleVars["--text-supporting-size"],
    fontWeight: fontWeightVars["--font-weight-medium"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    userSelect: "none",
  },
});

// Copied from Astryx 0.7.19 `Kbd/Kbd.tsx`, with the English strings of
// `i18n/generated-english/Kbd/Kbd.generated.ts` in place of their keys.
const KEY_DISPLAY = new Map<string, string>([
  ["enter", "↵"],
  ["backspace", "⌫"],
  ["tab", "⇥"],
  ["up", "↑"],
  ["down", "↓"],
  ["left", "←"],
  ["right", "→"],
  ["plus", "+"],
]);

const APPLE_MODIFIER_DISPLAY = new Map<string, string>([
  ["mod", "⌘"],
  ["meta", "⌘"],
  ["ctrl", "⌃"],
  ["alt", "⌥"],
  ["shift", "⇧"],
]);

const MODIFIER_SHORT_TEXT = new Map<string, string>([
  ["mod", "Ctrl"],
  ["ctrl", "Ctrl"],
  ["alt", "Alt"],
  ["shift", "Shift"],
  ["meta", "Win"],
]);

const KBD_KEY_ALIASES = new Map<string, string>([
  ["esc", "escape"],
  ["return", "enter"],
]);

const KEY_LABEL = new Map<string, string>([
  ["ctrl", "Control"],
  ["alt", "Alt"],
  ["shift", "Shift"],
  ["enter", "Enter"],
  ["backspace", "Backspace"],
  ["escape", "Escape"],
  ["tab", "Tab"],
  ["up", "Up arrow"],
  ["down", "Down arrow"],
  ["left", "Left arrow"],
  ["right", "Right arrow"],
  ["plus", "Plus"],
]);

const keyDisplay = (key: string, isApple: boolean): string =>
  (isApple ? APPLE_MODIFIER_DISPLAY.get(key) : MODIFIER_SHORT_TEXT.get(key)) ??
  (key === "escape" ? "Esc" : (KEY_DISPLAY.get(key) ?? key.toUpperCase()));

const keyLabel = (key: string, isApple: boolean): string =>
  key === "mod"
    ? isApple
      ? "Command"
      : "Control"
    : (KEY_LABEL.get(key) ?? key.toUpperCase());

/** Astryx's `isApplePlatform`, for a browser. */
const isApplePlatform = (): boolean => {
  const uaData = (
    navigator as Navigator & { readonly userAgentData?: { platform?: unknown } }
  ).userAgentData;
  const named =
    typeof uaData?.platform === "string" ? uaData.platform.trim() : "";
  if (named !== "" && named.toLowerCase() !== "unknown") {
    return /mac/iu.test(named);
  }
  return /Mac|iPhone|iPad|iPod/u.test(navigator.platform);
};

const DetectPlatform = Mount.make("Kbd.DetectPlatform", {}, () =>
  Effect.sync(isApplePlatform),
);

const KbdMessage = UiSchema.TaggedEnum({
  DetectedPlatform: { isApple: Schema.Boolean },
});

/** The shortcut with the platform in its Model, read once it mounts. */
const HeldKbd = Html.component({
  name: "AstryxKbd",
  props: Schema.Struct({
    keys: Schema.String,
    className: Schema.String,
    style: Schema.Record(Schema.String, Schema.String),
  }),
  model: Schema.Struct({ isApple: Schema.Boolean }),
  message: KbdMessage,
  restore: false,
}).make({
  init: () => ({ isApple: false }),
  update: ($, { isApple }) => $.evolve({ isApple: () => isApple }),
  view: (h, model) => {
    const { keys, className, style } = h.props;
    const parts = keys
      .split("+")
      .map((key) => key.trim().toLowerCase())
      .map((key) => KBD_KEY_ALIASES.get(key) ?? key);
    const name = parts.map((key) => keyLabel(key, model.isApple)).join(" + ");
    const root = withThemeProps(elementOf(h, "span"), "kbd", {})
      .class(className)
      .attr("role", "img")
      .attr("aria-label", name)
      .onMount(
        DetectPlatform().pipe(
          Mount.map((isApple) => KbdMessage.DetectedPlatform({ isApple })),
        ),
      );
    return (Object.keys(style).length > 0 ? root.style(style) : root).children(
      ...parts.map((key) =>
        withStyleX(withThemeProps(elementOf(h, "kbd"), "kbd-key", {}), [
          styles.kbd,
        ])
          .attr("aria-hidden", "true")
          .children(keyDisplay(key, model.isApple)),
      ),
    );
  },
});

/** The props that draw the shortcut, with Astryx's names. */
export interface KbdLookProps {
  /** Keys joined by `+`, such as `"mod+k"` or `"shift+enter"`. */
  readonly keys: string;
  /** StyleX styles merged after the group's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export interface KbdProps extends KbdLookProps {
  /** Names the instance under its parent; two shortcuts there each need one. */
  readonly key?: string | undefined;
}

export const KbdOmittedProps = {
  className: sharedOmissions.className,
  style: sharedOmissions.style,
  ref: sharedOmissions.ref,
} satisfies OmittedProps;

/** A keyboard shortcut with Astryx's look. */
export const Kbd = <M>(h: Html.H<M>, props: KbdProps) => {
  const styled = stylex.props([styles.wrapper, props.xstyle] as never);
  const style: Record<string, string> = {};
  for (const [name, value] of Object.entries(styled.style ?? {})) {
    style[name] = String(value);
  }
  return HeldKbd(h, {
    key: props.key,
    props: {
      keys: props.keys,
      className: styled.className ?? "",
      style,
    },
  });
};
