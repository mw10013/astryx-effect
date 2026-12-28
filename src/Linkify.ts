// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `useLinkify`, after Astryx 0.7.35 `Link/useLinkify.tsx`: `linkify`
 * finds the links in plain text, and `Linkify` draws them as `Link`s. For
 * Markdown, `Markdown` finds bare URLs itself.
 *
 * A URL drops the punctuation that ends a sentence, which Astryx keeps in it,
 * so "See https://example.com." links the page and not the full stop.
 */

import type * as Html from "effect/ui/html/Html";

import { elementOf, type ElementOf } from "./internal.ts";
import { Link } from "./Link.ts";

/** Text to find and link, such as an issue's number. */
export interface LinkifyPattern {
  readonly pattern: RegExp;
  readonly href: (match: RegExpExecArray) => string;
  /** The link's text; the matched text by default. */
  readonly label?: ((match: RegExpExecArray) => string) | undefined;
  /** Opens in a new tab. */
  readonly isExternal?: boolean | undefined;
}

export interface LinkifyOptions {
  /** Patterns of the app's own. One beats the built-in ones that match at the same place. */
  readonly patterns?: readonly LinkifyPattern[] | undefined;
  /** Whether URLs and email addresses are found too; `true` by default. */
  readonly hasBuiltins?: boolean | undefined;
}

export interface LinkifiedLink {
  readonly href: string;
  readonly label: string;
  readonly isExternal: boolean;
}

// After Astryx 0.7.35 `Link/useLinkify.tsx`.
const BUILTINS: readonly LinkifyPattern[] = [
  {
    pattern: /https?:\/\/[^\s<>'")\]},]*[^\s<>'")\]},.!?;:]/gu,
    href: ([url]) => url,
    isExternal: true,
  },
  {
    // A match starts only where a local part does, so a long word is read once.
    pattern:
      /(?<![a-zA-Z0-9._%+-])[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/gu,
    href: ([address]) => `mailto:${address}`,
  },
];

const allMatches = (text: string, { pattern }: LinkifyPattern) =>
  text.matchAll(
    pattern.global ? pattern : new RegExp(pattern, `${pattern.flags}g`),
  );

/**
 * Splits `text` into plain text and links. Of two matches that overlap the
 * earlier one wins, and of two that start together the earlier pattern's.
 */
export const linkify = (
  text: string,
  { patterns = [], hasBuiltins = true }: LinkifyOptions = {},
): readonly (string | LinkifiedLink)[] => {
  const found = [...patterns, ...(hasBuiltins ? BUILTINS : [])]
    .flatMap((pattern) =>
      [...allMatches(text, pattern)].map((match) => ({ pattern, match })),
    )
    .filter(({ match }) => match[0] !== "")
    .toSorted((a, b) => a.match.index - b.match.index);
  const segments: (string | LinkifiedLink)[] = [];
  let end = 0;
  for (const { pattern, match } of found) {
    if (match.index < end) continue;
    segments.push(text.slice(end, match.index), {
      href: pattern.href(match),
      label: pattern.label?.(match) ?? match[0],
      isExternal: pattern.isExternal === true,
    });
    end = match.index + match[0].length;
  }
  segments.push(text.slice(end));
  return segments.filter((segment) => segment !== "");
};

/** `text` with its URLs, email addresses and `patterns` drawn as `Link`s. */
export const Linkify = <M>(
  h: Html.H<M>,
  options: LinkifyOptions,
  text: string,
): ElementOf<M, "span"> =>
  elementOf(h, "span").children(
    linkify(text, options).map((segment) =>
      typeof segment === "string"
        ? segment
        : Link(
            h,
            { href: segment.href, isExternalLink: segment.isExternal },
            segment.label,
          ),
    ),
  );
