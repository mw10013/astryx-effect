/**
 * What a field that opens a list needs beyond the kit: `Typeahead`,
 * `Tokenizer` and `MultiSelector` draw on kit lists that don't join the kit's
 * stack of layers.
 */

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
