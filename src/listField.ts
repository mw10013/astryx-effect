/**
 * What a field that opens a list needs beyond the kit: `Typeahead`,
 * `Tokenizer` and `MultiSelector` draw on kit lists that don't join the kit's
 * stack of layers, and its combobox takes two keys these fields leave alone.
 */

import * as Stream from "effect/Stream";
import type * as Html from "effect/ui/html/Html";
import * as Dismissal from "effect/ui/kit/Dismissal";
import * as Mount from "effect/ui/Mount";
import * as View from "effect/ui/View";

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

const isKeyHandler = (
  handler: unknown,
): handler is (event: Html.KeyPayload) => unknown =>
  typeof handler === "function";

/**
 * The kit combobox's `input` part without the kit's handling of two keys,
 * which go on to the browser and the page as they came:
 *
 * - Space, which picks the highlighted row while the input is empty. The
 *   browser types it instead.
 * - Escape with the list closed, which clears the value and cancels the key,
 *   so a dialog around the field stays open.
 */
export const keepInputKeys = <R>(
  input: View.Part<"input", [], R>,
  { open }: { readonly open: boolean },
) => {
  const withoutKeys = (kit: View.Owned): View.Owned => {
    const keydown: unknown = kit.handlers.keydown;
    if (!isKeyHandler(keydown)) return kit;
    const kept = (event: Html.KeyPayload) =>
      event.key === " " || (event.key === "Escape" && !open)
        ? undefined
        : keydown(event);
    return { ...kit, handlers: { ...kit.handlers, keydown: kept } };
  };
  return View.wrapPart(
    input,
    <B extends View.PartTarget<"input">>(target: B): ReturnType<B["attr"]> => {
      const drawn = input(target);
      const builder: unknown = drawn;
      if (!View.isElementBuilder(builder)) return drawn;
      // A part adds its layer after those already there.
      const last = builder.owned.length - 1;
      return View.withFields(drawn, {
        owned: builder.owned.map((layer, index) =>
          index === last ? withoutKeys(layer) : layer,
        ),
      });
    },
  );
};
