// Copyright (c) Meta Platforms, Inc. and affiliates.

/** Mounts that read and take focus. */

import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import * as Component from "effect/ui/Component";
import * as Mount from "effect/ui/Mount";

/** Whether focus is inside the element, each time it enters or leaves. */
export const focusMoves = (element: HTMLElement) =>
  Stream.merge(
    Stream.fromEventListener<FocusEvent>(element, "focusin").pipe(
      Stream.map(() => true),
    ),
    Stream.fromEventListener<FocusEvent>(element, "focusout").pipe(
      Stream.filter(
        ({ relatedTarget }) =>
          !(relatedTarget instanceof Node && element.contains(relatedTarget)),
      ),
      Stream.map(() => false),
    ),
  );

export const TrackFocus = Mount.makeStream("Astryx.TrackFocus", {}, focusMoves);

export const TakeFocus = Mount.make(
  "Astryx.TakeFocus",
  {},
  (control: HTMLElement) =>
    Effect.sync(() => {
      control.focus({ preventScroll: true });
      return Component.noop;
    }),
);
