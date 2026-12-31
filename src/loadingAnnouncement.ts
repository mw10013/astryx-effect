import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Component from "effect/ui/Component";
import * as Mount from "effect/ui/Mount";

import { speakMessages } from "./Announcement.ts";
import { classOf } from "./internal.ts";
import { localeOf } from "./locale.ts";
import { visuallyHiddenStyles } from "./VisuallyHidden.ts";

const loading = new Map([
  ["ar", "جارٍ التحميل"],
  ["es", "Cargando"],
  ["fa", "در حال بارگذاری"],
  ["fr", "Chargement"],
]);

export const loadingMessage = (h: object) =>
  loading.get(new Intl.Locale(localeOf(h)).language) ?? "Loading";

// Button and progressbar descendants can be presentational. Keep the live
// region outside both, in the same modal when one is open.
export const SpeakLoading = Mount.make(
  "AstryxLoading.Speak",
  { args: { message: Schema.String, buttonOverlay: Schema.Boolean } },
  (node: HTMLElement, { buttonOverlay }, changes) =>
    Effect.suspend(() => {
      const owner = buttonOverlay ? node.parentElement : node;
      if (
        !owner ||
        owner.closest('[aria-hidden="true"], [hidden], [inert]') ||
        owner.parentElement?.closest(
          '[role="log"], [role="status"], [role="alert"], [aria-live="polite"], [aria-live="assertive"]',
        ) ||
        (!buttonOverlay && owner.getAttribute("role") !== "progressbar") ||
        !owner.checkVisibility({ visibilityProperty: true })
      )
        return Effect.succeed(Component.noop);

      const doc = owner.ownerDocument;
      const status = doc.createElement("span");
      status.className = classOf(visuallyHiddenStyles.visuallyHidden);
      status.setAttribute("role", "status");
      status.setAttribute("aria-atomic", "true");
      status.lang =
        owner.closest("[lang]")?.getAttribute("lang") ??
        doc.documentElement.lang;
      (owner.closest('dialog, [aria-modal="true"]') ?? doc.body).append(status);
      return speakMessages(
        status,
        changes.pipe(
          Stream.map(({ message }) =>
            buttonOverlay || doc.readyState === "complete"
              ? message
              : undefined,
          ),
        ),
      ).pipe(
        Effect.ensuring(
          Effect.sync(() => {
            status.remove();
          }),
        ),
      );
    }),
);
