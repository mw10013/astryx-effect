// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * A source whose URL fails Effect Markdown’s URL check renders without a link.
 */

import type * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";

import type { OmittedProps } from "./internal.ts";
import { markdownCitation, type MarkdownSource } from "./markdownCitation.ts";

export type CitationSource<M = never, R = never> = MarkdownSource<M, R>;

export interface CitationProps<M, R = never> {
  readonly source: CitationSource<M, R>;
  readonly number: number;
  readonly variant?: "label" | "number" | undefined;
  readonly "data-testid"?: string | undefined;
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const CitationOmittedProps = {} satisfies OmittedProps;

export const Citation = <M, R = never>(
  h: Html.H<M>,
  props: CitationProps<M, R>,
) => {
  const { source } = props;
  const resolved =
    typeof source.icon === "string"
      ? { ...source, src: source.src ?? source.icon, icon: undefined }
      : source;
  return markdownCitation(
    h,
    {
      source: resolved,
      number: props.number,
      variant: props.variant ?? "label",
    },
    props,
  );
};
