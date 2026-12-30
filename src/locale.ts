import { type Scope, scopeOf } from "./scope.ts";

/**
 * The default locale for ports outside an InternationalizationProvider. Astryx's
 * internationalization doc forbids the host's locale (INV3): the server's
 * and the browser's differ, so the two would render different text.
 */
export const LOCALE = "en";

export const localeIn = (scope: Scope | undefined): string =>
  scope?.locale ?? LOCALE;

export const localeOf = (h: object): string => localeIn(scopeOf(h));

export const directionOf = (h: object): "ltr" | "rtl" =>
  scopeOf(h).direction ?? "ltr";

export const calendarOf = (h: object) => scopeOf(h).calendar ?? "gregory";

const RTL_SCRIPTS = new Set([
  "Adlm",
  "Arab",
  "Hebr",
  "Nkoo",
  "Rohg",
  "Samr",
  "Syrc",
  "Thaa",
]);

export const directionFor = (locale: string): "ltr" | "rtl" =>
  RTL_SCRIPTS.has(new Intl.Locale(locale).maximize().script ?? "")
    ? "rtl"
    : "ltr";
