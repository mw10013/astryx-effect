// Copyright (c) Meta Platforms, Inc. and affiliates.

/** What `PowerSearch` and its bottom sheets share. */

import {
  colorVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Predicate from "effect/Predicate";
import * as Schema from "effect/Schema";
import * as SchemaGetter from "effect/SchemaGetter";
import type * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import type { FieldLookProps } from "./fieldParts.ts";
import type { Glyph } from "./glyph.ts";
import type { IconName } from "./icons.ts";
import { elementOf, withStyleX } from "./internal.ts";
import { LOCALE } from "./locale.ts";
import {
  type OperatorValue,
  type PowerSearchConfig,
  PowerSearchFilter,
} from "./powerSearchConfig.ts";
import type { PowerSearchEditorProps } from "./PowerSearchFilterEditor.ts";
import { suggestionsOf } from "./powerSearchSuggestions.ts";
import type { PowerSearchTokenProps } from "./PowerSearchToken.ts";
import type { TokenizerSize } from "./Tokenizer.ts";

export type PowerSearchSize = TokenizerSize;
export type PowerSearchChangeType = "add" | "edit" | "remove";

// Copied from Astryx 0.7.35 `PowerSearch/PowerSearch.tsx`.
const styles = stylex.create({
  resultCount: {
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    color: colorVars["--color-text-secondary"],
    whiteSpace: "nowrap",
  },
});

/** View functions that draw the filters of one operator value type. */
export interface PowerSearchComponentOverride {
  /** Draws the filter's token. Pass its props on to `PowerSearchToken`. */
  readonly Token?:
    | (<M>(h: Html.H<M>, props: PowerSearchTokenProps<M>) => View.Input<M>)
    | undefined;
  /** Draws the popover's content, such as a `PowerSearchFilterEditor`. */
  readonly Editor?:
    | (<M>(h: Html.H<M>, props: PowerSearchEditorProps<M>) => View.Input<M>)
    | undefined;
}

export type PowerSearchComponents = Readonly<
  Partial<Record<OperatorValue["type"], PowerSearchComponentOverride>>
>;

/** The look props the component's own view draws from. */
export interface PowerSearchHeldLook extends Pick<
  FieldLookProps,
  "status" | "statusVariant"
> {
  /** "Search" by default. */
  readonly label?: string | undefined;
  /** `true` by default. */
  readonly isLabelHidden?: boolean | undefined;
  /** Shown while there is no filter; "Search…" by default. */
  readonly placeholder?: string | undefined;
  /** Focuses the input once it is drawn. */
  readonly hasAutoFocus?: boolean | undefined;
  /** A button that removes every filter that is not read-only; `true` by default. */
  readonly hasClear?: boolean | undefined;
  /** A glyph, or a registered name, before the tokens. */
  readonly startIcon?: Glyph | IconName | undefined;
  /** The longest text of a token, in characters; 40 by default. */
  readonly maxTokenLength?: number | undefined;
  /** The most rows a value's list shows; 10 by default. */
  readonly maxOperatorMenuItems?: number | undefined;
  /** The most rows a typed text shows; 10 by default. Every field is listed before. */
  readonly maxSearchResults?: number | undefined;
  /** The list's width in pixels; it is never narrower than the field. */
  readonly menuWidth?: number | undefined;
  /** "Apply" by default. */
  readonly popoverSaveButtonLabel?: string | undefined;
  /**
   * The IANA zone dates are read and written in. Without it a day is the UTC
   * day, and a date with a time of day shows in the viewer's zone.
   */
  readonly timezoneID?: string | undefined;
  /** How many rows match: a number reads as "N results", a text as it is. */
  readonly resultCount?: number | string | undefined;
  /** `md` by default. */
  readonly size?: PowerSearchSize | undefined;
  /** The view functions that draw some types of filter, by operator value type. */
  readonly components?: PowerSearchComponents | undefined;
  /** StyleX styles for the field. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const LookProp = Schema.declare(
  (u): u is PowerSearchHeldLook => Predicate.isObject(u),
  {
    expected: "the look props",
    toCodecJson: () =>
      Schema.link<PowerSearchHeldLook>()(Schema.String, {
        decode: SchemaGetter.forbidden(() => "look props have no JSON form"),
        encode: SchemaGetter.transform(({ label = "Search" }) => label),
      }),
  },
);

export const changeFields = {
  filters: Schema.Array(PowerSearchFilter),
  changeType: Schema.Literals(["add", "edit", "remove"]),
  index: Schema.Number,
};

export const PowerSearchEvents = UiSchema.TaggedEnum({
  /** The new filters, and the index of the one that changed. */
  Changed: changeFields,
  /** The text typed in the search itself. */
  RequestedInputValue: { inputValue: Schema.String },
  /** The text typed in the list of a value being edited. */
  RequestedSearch: {
    field: Schema.String,
    operator: Schema.String,
    query: Schema.String,
  },
});
export type PowerSearchEvents = typeof PowerSearchEvents.Type;

const COUNT = new Intl.NumberFormat(LOCALE);

const resultCountText = (count: number | string): string =>
  typeof count === "string"
    ? count
    : `${COUNT.format(count)} result${count === 1 ? "" : "s"}`;

export const resultCount = <M>(h: Html.H<M>, count: number | string) =>
  withStyleX(elementOf(h, "span"), styles.resultCount)
    .attr("role", "status")
    .children(resultCountText(count));

export const DEFAULT_TOKEN_LENGTH = 40;

export const suggestions = (
  config: PowerSearchConfig,
  text: string,
  { maxSearchResults = 10, maxOperatorMenuItems = 10 }: PowerSearchHeldLook,
) => suggestionsOf(config, text, { maxSearchResults, maxOperatorMenuItems });
