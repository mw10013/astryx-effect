// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * The direction of a label that cuts its own text with an ellipsis, copied
 * from Astryx 0.7.19 `utils/textDirection.ts` and the `STRONG_RTL` set of
 * `i18n/firstStrongDirection.ts`, which Astryx keeps private.
 */

import * as stylex from "@stylexjs/stylex";

// Copied from Astryx 0.7.19 `i18n/firstStrongDirection.ts`.
const STRONG_RTL =
  /[\p{Script=Adlam}\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Mandaic}\p{Script=Nko}\p{Script=Samaritan}\p{Script=Syriac}\p{Script=Thaana}\u061B\u061C\u061F\u0640\u200F\u{10800}-\u{10FFF}\u{1E800}-\u{1EFFF}]/u;

const LETTER = /\p{Letter}/u;

const hasStrongLeftToRight = (text: string): boolean => {
  for (const character of text) {
    if (LETTER.test(character) && !STRONG_RTL.test(character)) return true;
  }
  return false;
};

/**
 * Astryx's `cutTextDirection`: `ltr` for text with no right-to-left letter,
 * `rtl` for text whose letters are all right-to-left, and none for text that
 * mixes both or for content that is not text, which follows the page.
 */
export const cutTextDirection = (
  content: unknown,
): "ltr" | "rtl" | undefined => {
  if (typeof content !== "string" && typeof content !== "number") {
    return undefined;
  }
  const text = String(content);
  if (!STRONG_RTL.test(text)) return "ltr";
  return hasStrongLeftToRight(text) ? undefined : "rtl";
};

// Copied from Astryx 0.7.19 `utils/textDirection.ts`.
export const truncatedTextStyles = stylex.create({
  pageAlign: {
    textAlign: stylex.firstThatWorks("match-parent", "-webkit-match-parent"),
  },
});
