import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Component from "effect/ui/Component";
import type * as Html from "effect/ui/html/Html";
import * as Mount from "effect/ui/Mount";

import { VisuallyHidden } from "./VisuallyHidden.ts";

export const speakMessages = (
  element: HTMLElement,
  messages: Stream.Stream<string | undefined>,
) =>
  messages.pipe(
    Stream.switchMap((message) =>
      Stream.fromEffect(
        Effect.gen(function* () {
          element.textContent = "";
          if (message === undefined || message === "") return;
          yield* Effect.sleep("50 millis");
          element.textContent = message;
        }),
      ),
    ),
    Stream.runDrain,
    Effect.as(Component.noop),
  );

const Speak = Mount.make(
  "AstryxAnnouncement.Speak",
  {
    args: {
      message: Schema.optional(Schema.String),
      occasion: Schema.optional(Schema.Union([Schema.String, Schema.Number])),
    },
  },
  (element: HTMLElement, _args, changes) =>
    speakMessages(element, changes.pipe(Stream.map(({ message }) => message))),
);

/** A persistent live region. Change `occasion` to repeat the same message. */
export const Announcement = <M>(
  h: Html.H<M>,
  {
    message,
    occasion,
  }: {
    readonly message?: string | undefined;
    readonly occasion?: string | number | undefined;
  },
) =>
  VisuallyHidden(h)
    .attrs({ role: "status", "aria-atomic": "true" })
    .onMount(Speak({ message, occasion }));
