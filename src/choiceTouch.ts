import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Effect from "effect/Effect";
import * as Mount from "effect/ui/Mount";

import { distanceTo } from "./gestureMath.ts";
import { afterTouchClick, makePressFeedback } from "./pressFeedback.ts";

export const choiceStyles = stylex.create({
  row: {
    userSelect: { default: null, ":is([data-choice-held])": "none" },
    WebkitUserSelect: { default: null, ":is([data-choice-held])": "none" },
    WebkitTouchCallout: { default: null, ":is([data-choice-held])": "none" },
    isolation: { default: null, "@media (pointer: coarse)": "isolate" },
    "--choice-press": {
      default: "transparent",
      ':is([data-astryx-press="on"])': colorVars["--color-overlay-pressed"],
    },
  },
  band: {
    display: { default: "none", "@media (pointer: coarse)": "block" },
    position: "absolute",
    inset: 0,
    zIndex: -1,
  },
});

export const HoldChoice = Mount.make(
  "AstryxChoice.Hold",
  {},
  (row: HTMLElement) =>
    Effect.callback<never>(() => {
      const listeners = new AbortController();
      let held: AbortController | undefined;
      const release = () => {
        held?.abort();
        delete row.dataset.choiceHeld;
      };
      row.addEventListener(
        "pointerdown",
        (event) => {
          if (
            !event.isPrimary ||
            (event.pointerType !== "pen" && event.pointerType !== "touch") ||
            !(event.target instanceof Element) ||
            !event.target.closest(
              'button:is([role="checkbox"], [role="radio"]):not(:disabled, [aria-disabled="true"])',
            )
          )
            return;
          release();
          held = new AbortController();
          row.dataset.choiceHeld = "";
          const options = { capture: true, signal: held.signal };
          const end = (up: PointerEvent) => {
            if (up.pointerId === event.pointerId) release();
          };
          window.addEventListener("pointerup", end, options);
          window.addEventListener("pointercancel", end, options);
          window.addEventListener("blur", release, { signal: held.signal });
        },
        { signal: listeners.signal },
      );
      return Effect.sync(() => {
        listeners.abort();
        release();
      });
    }),
);

export const ChoicePress = makePressFeedback(
  "AstryxChoice.TouchPress",
  (band, row, event) => {
    if (
      event.target instanceof Element &&
      event.target.closest(
        'button:not([role="checkbox"], [role="radio"]), a[href], input, select, textarea',
      )
    )
      return;
    const { clientX: x, clientY: y } = event;
    const distance = (element: Element) => distanceTo(element, { x, y });
    if (event.target !== band) return { target: row };
    let nearest = distance(row);
    if (nearest === 0) return { target: row };
    let target = row;
    for (const element of row.ownerDocument.elementsFromPoint(x, y)) {
      if (!(element instanceof HTMLElement) || row.contains(element)) continue;
      if (
        element.matches("button, a[href], input, label, select, textarea") &&
        distance(element) === 0
      ) {
        target = element;
        break;
      }
      if (element.matches("[data-choice-band]") && element.parentElement) {
        const gap = distance(element.parentElement);
        if (gap < nearest) {
          nearest = gap;
          target = element.parentElement;
        }
      }
    }
    if (target === row) return { target: row };
    band.style.pointerEvents = "none";
    return {
      target,
      release: () => {
        afterTouchClick(() => {
          band.style.removeProperty("pointer-events");
        });
      },
    };
  },
);
