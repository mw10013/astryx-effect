import type { CalendarSystem } from "@astryxdesign/core/i18n";
import type * as Html from "effect/ui/html/Html";
import * as KitDirection from "effect/ui/kit/DirectionProvider";
import type * as View from "effect/ui/View";

import { directionFor, LOCALE } from "./locale.ts";
import { ScopeProvider } from "./scope.ts";

export interface InternationalizationProviderProps<M, R = never> {
  readonly key?: string | undefined;
  readonly locale: string;
  readonly direction?: "ltr" | "rtl" | undefined;
  /** Calendar for date formatting, Gregorian by default. */
  readonly calendar?: CalendarSystem | undefined;
  readonly view: (h: Html.H<M>) => View.Content<M, R>;
}

const supportedCalendars = Intl.supportedValuesOf?.("calendar");
const resolveCalendar = (calendar: CalendarSystem): CalendarSystem => {
  if (calendar === "gregory") return calendar;
  if (supportedCalendars !== undefined) {
    return supportedCalendars.includes(calendar) ? calendar : "gregory";
  }
  try {
    return new Intl.DateTimeFormat(LOCALE, { calendar }).resolvedOptions()
      .calendar === calendar
      ? calendar
      : "gregory";
  } catch {
    return "gregory";
  }
};

/** Sets the region's language, formatting locale, calendar and keyboard direction. */
export const InternationalizationProvider = <M, R = never>(
  h: Html.H<M>,
  {
    key,
    locale,
    direction = directionFor(locale),
    calendar = "gregory",
    view,
  }: InternationalizationProviderProps<M, R>,
) => {
  const supportedLocale =
    Intl.DateTimeFormat.supportedLocalesOf(locale)[0] ?? LOCALE;
  return KitDirection.DirectionProvider(h, {
    key,
    props: { direction },
    view: () =>
      h.div
        .attrs({ lang: locale, dir: direction })
        .style({ display: "contents" })
        .children(
          ScopeProvider(h, {
            patch: {
              locale: supportedLocale,
              direction,
              calendar: resolveCalendar(calendar),
            },
            view,
          }),
        ),
  });
};

export { calendarOf, directionOf, localeOf } from "./locale.ts";
