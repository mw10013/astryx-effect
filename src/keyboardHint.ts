// Copyright (c) Meta Platforms, Inc. and affiliates.

import {
  colorVars,
  radiusVars,
  shadowVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Effect from "effect/Effect";
import type * as Html from "effect/ui/html/Html";
import * as Mount from "effect/ui/Mount";

import { elementOf, withStyleX } from "./internal.ts";
import { Kbd } from "./Kbd.ts";
import { layerViewportInset } from "./layerViewportInset.stylex.ts";

// Copied from Astryx 0.7.35 `hooks/anchoredHint.tsx`.
const HINT_FADE_DURATION = "150ms";

export const hintStyles = stylex.create({
  anchor: { anchorName: "--keyboard-hint" },
  passive: { positionAnchor: "--keyboard-hint", pointerEvents: "none" },
  hint: {
    position: "fixed",
    margin: 0,
    borderWidth: 0,
    borderStyle: "none",

    backgroundColor: colorVars["--color-background-popover"],
    borderRadius: radiusVars["--radius-element"],
    boxShadow: shadowVars["--shadow-low"],
    paddingBlockStart: spacingVars["--spacing-1"],
    paddingBlockEnd: spacingVars["--spacing-1"],
    paddingInlineStart: spacingVars["--spacing-2"],
    paddingInlineEnd: spacingVars["--spacing-2"],

    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    color: colorVars["--color-text-secondary"],
    whiteSpace: "nowrap",

    opacity: {
      default: 0,
      ":popover-open": 1,
    },
    transitionProperty: "opacity, display, overlay",
    transitionDuration: HINT_FADE_DURATION,
    transitionBehavior: "allow-discrete",

    insetBlockStart: "anchor(end)",
    insetInlineStart: stylex.firstThatWorks(
      `max(${layerViewportInset.gutterInline}, anchor(inside))`,
      `max(${layerViewportInset.gutterInlineFallback}, anchor(inside))`,
    ),
    insetInlineEnd: 0,
    justifySelf: "self-start",
    width: "max-content",
    marginBlockStart: spacingVars["--spacing-2"],
    marginInlineEnd: stylex.firstThatWorks(
      `calc(${layerViewportInset.gutterInline})`,
      `calc(${layerViewportInset.gutterInlineFallback})`,
    ),
  },
  extra: { display: "var(--_segment-vertical-key-display, contents)" },
  keys: {
    display: "inline-flex",
    alignItems: "center",
    gap: spacingVars["--spacing-1"],
  },
  label: {
    marginInlineStart: spacingVars["--spacing-1"],
  },
});

const arrows = {
  horizontal: ["left", "right"],
  vertical: ["up", "down"],
} as const;

// As in Astryx 0.7.35 hooks/useKeyboardHint.tsx, the innermost group
// claims focus even after its own hint has been dismissed.
const claimed = new WeakSet<FocusEvent>();

export const showHint = Mount.make("KeyboardHint", {}, (hint: HTMLDivElement) =>
  Effect.callback<never>((_resume, signal) => {
    const group = hint.parentElement;
    if (!group) return;
    const withinGroup = ({ relatedTarget }: FocusEvent) =>
      relatedTarget instanceof Node && group.contains(relatedTarget);
    const anchorClasses =
      stylex.props(hintStyles.anchor).className?.split(" ") ?? [];
    let anchor: HTMLElement | undefined;
    const setAnchor = (target?: HTMLElement) => {
      anchor?.classList.remove(...anchorClasses);
      anchor = target;
      anchor?.classList.add(...anchorClasses);
    };
    signal.addEventListener("abort", () => {
      setAnchor();
    });
    let nested = false;
    let dismissed = false;
    const dismiss = () => {
      if (!hint.matches(":popover-open")) return;
      dismissed = true;
      hint.hidePopover();
      setAnchor();
    };
    group.addEventListener(
      "focusin",
      (event) => {
        const fromNested = nested;
        nested = claimed.has(event);
        if (nested) {
          dismiss();
          return;
        }
        claimed.add(event);
        const target = event.target;
        if (hint.matches(":popover-open") && target instanceof HTMLElement) {
          setAnchor(target);
          return;
        }
        if (
          dismissed ||
          !(target instanceof HTMLElement) ||
          !target.matches(":focus-visible") ||
          (!fromNested && withinGroup(event))
        )
          return;
        setAnchor(target);
        hint.showPopover();
      },
      { signal },
    );
    group.addEventListener(
      "focusout",
      (event) => {
        if (!withinGroup(event)) dismiss();
      },
      { signal },
    );
    group.addEventListener(
      "keydown",
      (event) => {
        if (event.key === "Escape" && hint.matches(":popover-open")) {
          event.preventDefault();
          dismiss();
        } else if (event.key.startsWith("Arrow")) dismiss();
      },
      { signal, capture: true },
    );
    group.addEventListener("pointerdown", dismiss, { signal });
  }),
);

export const keyboardHint = <M>(
  h: Html.H<M>,
  orientation: keyof typeof arrows | "both",
) =>
  withStyleX(elementOf(h, "div"), [hintStyles.hint, hintStyles.passive])
    .attr("popover", "manual")
    .attr("role", "none")
    .attr("aria-hidden", "true")
    .onMount(showHint())
    .children(
      withStyleX(elementOf(h, "span"), hintStyles.keys).children(
        arrows[orientation === "both" ? "horizontal" : orientation].map(
          (keys) => Kbd(h, { key: keys, keys }),
        ),
        orientation === "both" &&
          withStyleX(elementOf(h, "span"), hintStyles.extra).children(
            arrows.vertical.map((keys) => Kbd(h, { key: keys, keys })),
          ),
      ),
      withStyleX(elementOf(h, "span"), hintStyles.label).children(
        "to navigate",
      ),
    );
