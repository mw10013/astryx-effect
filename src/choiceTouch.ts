import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";

import { makePressFeedback } from "./pressFeedback.ts";

export const choiceStyles = stylex.create({
  row: {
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
    const contains = (element: Element) => {
      const rect = element.getBoundingClientRect();
      return (
        x >= rect.left && x < rect.right && y >= rect.top && y < rect.bottom
      );
    };
    if (event.target === band && !contains(row)) {
      const neighbor = row.ownerDocument
        .elementsFromPoint(x, y)
        .find(
          (element) =>
            !row.contains(element) &&
            element.matches(
              "button, a[href], input, label, select, textarea",
            ) &&
            contains(element),
        );
      if (neighbor instanceof HTMLElement) {
        band.style.pointerEvents = "none";
        return {
          target: neighbor,
          release: () =>
            requestAnimationFrame(() =>
              band.style.removeProperty("pointer-events"),
            ),
        };
      }
    }
    return { target: row };
  },
);
