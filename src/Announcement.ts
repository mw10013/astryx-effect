import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Component from "effect/ui/Component";
import type * as Html from "effect/ui/html/Html";
import * as Mount from "effect/ui/Mount";

import { classOf } from "./internal.ts";
import { VisuallyHidden, visuallyHiddenStyles } from "./VisuallyHidden.ts";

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

export const SpeakAnnouncement = Mount.make(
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
    .onMount(SpeakAnnouncement({ message, occasion }));

export const speakOutside = (
  owner: HTMLElement,
  messages: Stream.Stream<string | undefined>,
) =>
  Effect.suspend(() => {
    const doc = owner.ownerDocument;
    const status = doc.createElement("span");
    status.className = classOf(visuallyHiddenStyles.visuallyHidden);
    status.setAttribute("role", "status");
    status.setAttribute("aria-atomic", "true");
    const eligibleMessages = messages.pipe(
      Stream.map((message) => {
        if (
          owner.closest('[aria-hidden="true"], [hidden], [inert]') ||
          owner.parentElement?.closest(
            '[role="log"], [role="status"], [role="alert"], [aria-live="polite"], [aria-live="assertive"]',
          ) ||
          !owner.checkVisibility({ visibilityProperty: true })
        ) {
          status.remove();
          return undefined;
        }
        status.lang =
          owner.closest("[lang]")?.getAttribute("lang") ??
          doc.documentElement.lang;
        const parent = owner.closest('dialog, [aria-modal="true"]') ?? doc.body;
        if (status.parentElement !== parent) parent.append(status);
        return message;
      }),
    );
    return speakMessages(status, eligibleMessages).pipe(
      Effect.ensuring(
        Effect.sync(() => {
          status.remove();
        }),
      ),
    );
  });
