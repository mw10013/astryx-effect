/**
 * When what is painted around an element may have changed: a scheme or a
 * background. Nothing in the page says so, so this watches the attributes that
 * carry a look, on the element's ancestors, and the reader's color scheme.
 */

import * as Effect from "effect/Effect";
import * as Queue from "effect/Queue";
import * as Stream from "effect/Stream";

const LOOK_ATTRIBUTES = [
  "class",
  "style",
  "data-theme",
  "data-astryx-theme",
  "data-astryx-media",
];

export const PREFERS_DARK = "(prefers-color-scheme: dark)";

/** `read` now, and again each time the look around `element` may differ. */
export const readsOfLook = <A>(
  element: HTMLElement,
  read: () => A,
): Stream.Stream<A> =>
  Stream.callback<A>((queue) =>
    Effect.acquireRelease(
      Effect.sync(() => {
        const offer = () => {
          Queue.offerUnsafe(queue, read());
        };
        const media = matchMedia(PREFERS_DARK);
        const attributes = new MutationObserver(offer);
        for (
          let node = element.parentElement;
          node !== null;
          node = node.parentElement
        ) {
          attributes.observe(node, { attributeFilter: LOOK_ATTRIBUTES });
        }
        // A background that fades in has its color only once it ends.
        const { ownerDocument } = element;
        const onTransition = ({ target }: Event) => {
          if (target instanceof Node && target.contains(element)) offer();
        };
        media.addEventListener("change", offer);
        ownerDocument.addEventListener("transitionend", onTransition);
        offer();
        return () => {
          attributes.disconnect();
          media.removeEventListener("change", offer);
          ownerDocument.removeEventListener("transitionend", onTransition);
        };
      }),
      (stop) => Effect.sync(stop),
    ),
  ).pipe(Stream.changes);
