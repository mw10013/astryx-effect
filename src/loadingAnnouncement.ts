import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Component from "effect/ui/Component";
import * as Mount from "effect/ui/Mount";

import { speakOutside } from "./Announcement.ts";
import { localeOf } from "./locale.ts";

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
  { args: { message: Schema.String, overlay: Schema.Boolean } },
  (node: HTMLElement, { overlay }, changes) =>
    Effect.suspend(() => {
      const owner = overlay ? node.parentElement : node;
      if (!owner || (!overlay && owner.getAttribute("role") !== "progressbar"))
        return Effect.succeed(Component.noop);

      return speakOutside(
        owner,
        changes.pipe(
          Stream.changesWith(() => overlay),
          Stream.map(({ message }) =>
            overlay || owner.ownerDocument.readyState === "complete"
              ? message
              : undefined,
          ),
        ),
      );
    }),
);
