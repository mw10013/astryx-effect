import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Component from "effect/ui/Component";
import * as Mount from "effect/ui/Mount";

import {
  makeMover,
  prefersReducedMotion,
  RELEASE_SPRING,
  springTo,
} from "./motion.ts";

// The kit owns the root's mount. Its status is a stable child beside the
// lists and preview, even when the dropped row changes parents.
export const sortableMotion = Mount.make(
  "SortableMotion",
  { args: { moving: Schema.optional(Schema.String), dropped: Schema.Boolean } },
  (status: HTMLElement, _, changes) =>
    Effect.gen(function* () {
      const root = status.parentElement;
      if (!root) return Component.noop;
      const window = root.ownerDocument.defaultView ?? globalThis.window;
      const stops = new Set<() => void>();
      const stop = () => {
        for (const cancel of stops) cancel();
      };
      const rows = () =>
        root.querySelectorAll<HTMLElement>("[data-sortable-item]");
      const before = new Map<string, DOMRect>();
      let moving: string | undefined;
      const release = () => {
        if (moving === undefined) return;
        before.clear();
        for (const row of rows())
          before.set(
            row.dataset.sortableItem ?? "",
            row.getBoundingClientRect(),
          );
        const preview = root.querySelector(":scope > [popover][inert]");
        if (preview) before.set(moving, preview.getBoundingClientRect());
      };
      window.addEventListener("click", release, true);
      window.addEventListener("pointerup", release, true);
      yield* Effect.addFinalizer(() =>
        Effect.sync(() => {
          window.removeEventListener("click", release, true);
          window.removeEventListener("pointerup", release, true);
          stop();
        }),
      );
      yield* Stream.runForEach(changes, (args) =>
        Effect.sync(() => {
          if (args.moving !== undefined) {
            stop();
            moving = args.moving;
            return;
          }
          const dropped = moving;
          moving = undefined;
          if (
            !args.dropped ||
            dropped === undefined ||
            prefersReducedMotion(window)
          )
            return;

          const shifts = [];
          for (const row of rows()) {
            const from = before.get(row.dataset.sortableItem ?? "");
            if (!from) continue;
            const to = row.getBoundingClientRect();
            const x = from.left - to.left;
            const y = from.top - to.top;
            if (x || y) shifts.push({ row, x, y });
          }
          for (const { row, x, y } of shifts) {
            const { translate, zIndex } = row.style;
            const mover = makeMover(window, { x, y }, (at) => {
              row.style.translate = `${String(at.x)}px ${String(at.y)}px`;
            });
            const cancel = () => {
              mover.stop();
              row.style.translate = translate;
              row.style.zIndex = zIndex;
              stops.delete(cancel);
            };
            stops.add(cancel);
            if (row.dataset.sortableItem === dropped) row.style.zIndex = "1";
            mover.set({ x, y });
            mover.play(
              {
                x: springTo(0, RELEASE_SPRING),
                y: springTo(0, RELEASE_SPRING),
              },
              cancel,
            );
          }
        }),
      );
      return Component.noop;
    }).pipe(Effect.scoped),
);
