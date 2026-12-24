/**
 * What a field that opens a list needs beyond the kit: `Typeahead`,
 * `Tokenizer` and `MultiSelector` draw on kit lists that don't join the kit's
 * stack of layers, and its combobox takes two keys these fields leave alone.
 */

import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import * as Dismissal from "effect/ui/kit/Dismissal";
import * as Mount from "effect/ui/Mount";

/**
 * On the positioner while the list is open: a press outside is the list's, so
 * a dialog around the field stays open. The kit's list closes itself.
 */
export const HoldListLayer = Mount.makeStream(
  "HoldListLayer",
  {},
  (positioner: HTMLElement) =>
    Dismissal.trackDismissal(positioner, { reasons: ["outside-press"] }).pipe(
      Stream.drain,
    ),
);

/**
 * On the kit combobox's input, keeps two plain keys from the kit, which
 * handles them before any handler of a port:
 *
 * - Space in an empty input with its list open picks the highlighted row. The
 *   browser types it instead.
 * - Escape with the list closed clears the value, and cancels the key, so a
 *   dialog around the field stays open. The input's parent gets it instead.
 *
 * The host listens at its root's capture phase, so this listens at the document's.
 */
export const KeepInputKeys = Mount.makeStream(
  "KeepInputKeys",
  {},
  (input: HTMLInputElement) =>
    Stream.callback<never>(() =>
      Effect.acquireRelease(
        Effect.sync(() => {
          const document = input.ownerDocument;
          const onKeyDown = (event: KeyboardEvent) => {
            if (
              event.composedPath()[0] !== input ||
              event.isComposing ||
              event.altKey ||
              event.ctrlKey ||
              event.metaKey ||
              event.shiftKey
            )
              return;
            const isOpen = input.getAttribute("aria-expanded") === "true";
            if (event.key === " " && isOpen && input.value === "") {
              event.stopPropagation();
            } else if (event.key === "Escape" && !isOpen) {
              event.stopPropagation();
              const passed = new KeyboardEvent(event.type, event);
              if (input.parentElement?.dispatchEvent(passed) === false)
                event.preventDefault();
            }
          };
          document.addEventListener("keydown", onKeyDown, { capture: true });
          return { document, onKeyDown };
        }),
        ({ document, onKeyDown }) =>
          Effect.sync(() => {
            document.removeEventListener("keydown", onKeyDown, {
              capture: true,
            });
          }),
      ),
    ),
);
