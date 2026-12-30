import type * as Html from "effect/ui/html/Html";
import * as KitDirection from "effect/ui/kit/DirectionProvider";
import type * as View from "effect/ui/View";

import { directionFor } from "./locale.ts";
import { ScopeProvider } from "./scope.ts";

export interface InternationalizationProviderProps<M, R = never> {
  readonly key?: string | undefined;
  readonly locale: string;
  readonly direction?: "ltr" | "rtl" | undefined;
  readonly view: (h: Html.H<M>) => View.Content<M, R>;
}

/** Sets the region's language, formatting locale and keyboard direction. */
export const InternationalizationProvider = <M, R = never>(
  h: Html.H<M>,
  {
    key,
    locale,
    direction = directionFor(locale),
    view,
  }: InternationalizationProviderProps<M, R>,
) =>
  KitDirection.DirectionProvider(h, {
    key,
    props: { direction },
    view: () =>
      h.div
        .attrs({ lang: locale, dir: direction })
        .style({ display: "contents" })
        .children(ScopeProvider(h, { patch: { locale, direction }, view })),
  });

export { directionOf, localeOf } from "./locale.ts";
