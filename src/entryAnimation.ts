// Copyright (c) Meta Platforms, Inc. and affiliates.

/** Astryx 0.7.35 `hooks/useEntryAnimation.ts` for Effect UI elements. */
import {
  durationVars,
  easeVars,
  spacingVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Effect from "effect/Effect";
import * as Component from "effect/ui/Component";
import type * as Html from "effect/ui/html/Html";
import * as Mount from "effect/ui/Mount";

import { type ElementOf, withStyleX } from "./internal.ts";
import { reducedMotionTransform } from "./reducedMotion.stylex.ts";

const initial = new WeakSet<Element>(
  typeof document === "undefined"
    ? []
    : document.querySelectorAll("[data-astryx-entry]"),
);
let firstFramePassed = false;
if (typeof window !== "undefined") {
  window.requestAnimationFrame(() => {
    firstFramePassed = true;
  });
}

export const Enter = Mount.make("Astryx.Enter", {}, (node: HTMLElement) =>
  Effect.gen(function* () {
    if (
      firstFramePassed &&
      !initial.has(node) &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      node.dataset.astryxEntering = node.dataset.astryxEntry;
      const animation = node
        .getAnimations()
        .find((item) => item instanceof CSSAnimation);
      if (animation)
        yield* Effect.promise(() => Promise.allSettled([animation.finished]));
      delete node.dataset.astryxEntering;
    }
    return Component.noop;
  }),
);

const slideDown = stylex.keyframes({
  from: { opacity: 0, translate: `0 calc(-1 * ${spacingVars["--spacing-2"]})` },
  to: { opacity: 1, translate: "0 0" },
});
const slideUp = stylex.keyframes({
  from: { opacity: 0, translate: `0 ${spacingVars["--spacing-2"]}` },
  to: { opacity: 1, translate: "0 0" },
});
const fadeIn = stylex.keyframes({ from: { opacity: 0 }, to: { opacity: 1 } });
const scaleIn = stylex.keyframes({
  from: { opacity: 0, scale: "0.95" },
  to: { opacity: 1, scale: "1" },
});

const styles = stylex.create({
  entry: {
    animationName: {
      default: null,
      ':is([data-astryx-entering="slideDown"])': slideDown,
      ':is([data-astryx-entering="slideUp"])': slideUp,
      ':is([data-astryx-entering="fadeIn"])': fadeIn,
      ':is([data-astryx-entering="scaleIn"])': scaleIn,
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    animationDuration: `calc(${durationVars["--duration-fast-max"]} * ${reducedMotionTransform.factor})`,
    animationTimingFunction: easeVars["--ease-standard"],
    animationFillMode: "backwards",
  },
});

export type EntryAnimationPreset =
  | "slideDown"
  | "slideUp"
  | "fadeIn"
  | "scaleIn";

/** Uses the element's mount. Initial and server-rendered content stays still. */
export const withEntryAnimation = <M, T extends Html.ContainerTag, R = never>(
  element: ElementOf<M, T, R>,
  preset: EntryAnimationPreset = "slideDown",
) =>
  withStyleX(element, styles.entry)
    .attr("data-astryx-entry", preset)
    .onMount(Enter());
