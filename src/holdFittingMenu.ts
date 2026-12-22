/**
 * Keeps a one-finger drag on a menu whose rows all fit from moving the page.
 * WebKit applies `overscroll-behavior: contain` only to a box that overflows,
 * so a menu with nothing to scroll would hand the drag to the page, which
 * iOS pulls to refresh. A menu that overflows keeps its own scroll, and a
 * pinch still zooms.
 *
 * Astryx's `DropdownMenu/menuTouchAction.stylex.ts` sets `touch-action` from a
 * measured overflow. This reads the overflow as the finger moves, so it needs
 * no observer, and cancels the drag as the kit's `Dialog` does.
 */

import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import * as Mount from "effect/ui/Mount";

export const HoldFittingMenu = Mount.makeStream(
  "HoldFittingMenu",
  {},
  (menu: HTMLElement) =>
    Stream.callback<never>(() =>
      Effect.acquireRelease(
        Effect.sync(() => {
          const onTouchMove = (event: TouchEvent) => {
            if (
              event.touches.length === 1 &&
              event.cancelable &&
              menu.scrollHeight <= menu.clientHeight
            )
              event.preventDefault();
          };
          menu.addEventListener("touchmove", onTouchMove, { passive: false });
          return onTouchMove;
        }),
        (onTouchMove) =>
          Effect.sync(() => {
            menu.removeEventListener("touchmove", onTouchMove);
          }),
      ),
    ),
);
