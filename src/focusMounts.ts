// Copyright (c) Meta Platforms, Inc. and affiliates.

/** Mounts that read and take focus, and one that reads the direction. */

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

export const TrackLeaving = Mount.makeStream(
  "Astryx.TrackLeaving",
  {},
  (element: HTMLElement) =>
    Stream.fromEventListener<FocusEvent>(element, "focusout").pipe(
      // A removed control is still connected as its event fires.
      Stream.debounce(0),
      Stream.filter(
        ({ target }) =>
          target instanceof Element &&
          target.isConnected &&
          !target.matches(":disabled") &&
          !element.contains(element.ownerDocument.activeElement),
      ),
      Stream.merge(
        Stream.fromEventListener<MouseEvent>(element.ownerDocument, "click", {
          capture: true,
        }).pipe(
          Stream.filter(
            ({ target }) =>
              target instanceof Node &&
              target.isConnected &&
              !element.contains(target),
          ),
        ),
      ),
      Stream.map(() => undefined),
    ),
);

/** Whether the element is right to left, on mount and as focus enters. */
export const ReadDirection = Mount.makeStream(
  "Astryx.ReadDirection",
  {},
  (element: HTMLElement) =>
    Stream.concat(
      Stream.succeed(undefined),
      Stream.fromEventListener<FocusEvent>(element, "focusin"),
    ).pipe(
      Stream.map(() => getComputedStyle(element).direction === "rtl"),
      Stream.changes,
    ),
);

export const TakeFocus = Mount.make(
  "Astryx.TakeFocus",
  {},
  (control: HTMLElement) =>
    Effect.sync(() => {
      control.focus({ preventScroll: true });
      return Component.noop;
    }),
);
