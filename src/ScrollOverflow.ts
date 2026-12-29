// Copyright (c) Meta Platforms, Inc. and affiliates.

import * as Effect from "effect/Effect";
import * as Queue from "effect/Queue";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Mount from "effect/ui/Mount";

export const ScrollOverflow = Schema.Struct({
  overflowStart: Schema.Boolean,
  overflowEnd: Schema.Boolean,
  hasOverflow: Schema.Boolean,
});
export type ScrollOverflow = typeof ScrollOverflow.Type;

export const readScrollOverflow = (scroller: HTMLElement): ScrollOverflow => {
  const travel = scroller.scrollWidth - scroller.clientWidth;
  const start = Math.abs(scroller.scrollLeft);
  return {
    overflowStart: start > 1 && travel > 1,
    overflowEnd: travel - start > 1,
    hasOverflow: travel > 1,
  };
};

/** Reports horizontal overflow on mount and when the overflow flags change. */
export const TrackScrollOverflow = Mount.makeStream(
  "Astryx.TrackScrollOverflow",
  {},
  (scroller: HTMLElement) =>
    Stream.callback<ScrollOverflow>((queue) =>
      Effect.acquireRelease(
        Effect.sync(() => {
          const report = () =>
            Queue.offerUnsafe(queue, readScrollOverflow(scroller));
          const resize = new ResizeObserver(report);
          const watch = () => {
            resize.disconnect();
            resize.observe(scroller);
            for (const child of scroller.children) resize.observe(child);
            report();
          };
          const mutation = new MutationObserver((records) => {
            if (
              records.some(
                ({ type, target }) =>
                  type === "childList" && target === scroller,
              )
            ) {
              watch();
            } else {
              report();
            }
          });
          mutation.observe(scroller, {
            childList: true,
            subtree: true,
            characterData: true,
            attributes: true,
            attributeFilter: ["class", "style"],
          });
          scroller.addEventListener("scroll", report, { passive: true });
          watch();
          return { report, resize, mutation };
        }),
        ({ report, resize, mutation }) =>
          Effect.sync(() => {
            scroller.removeEventListener("scroll", report);
            resize.disconnect();
            mutation.disconnect();
          }),
      ),
    ).pipe(
      Stream.changesWith(
        (left, right) =>
          left.overflowStart === right.overflowStart &&
          left.overflowEnd === right.overflowEnd &&
          left.hasOverflow === right.hasOverflow,
      ),
    ),
);
