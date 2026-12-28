// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `PowerSearchToken`: a filter as a `Token`, its field and operator
 * followed by its value in bold, with the look of Astryx 0.7.35
 * `PowerSearch/PowerSearch.tsx`. `PowerSearch` draws each filter with it, and
 * a `components` override can draw it inside its own.
 */

import { fontWeightVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as DateTime from "effect/DateTime";
import * as Option from "effect/Option";
import type * as Html from "effect/ui/html/Html";

import { Avatar } from "./Avatar.ts";
import { elementOf, type OmittedProps, withStyleX } from "./internal.ts";
import type {
  PowerSearchField,
  PowerSearchFilter,
  PowerSearchOperator,
} from "./powerSearchConfig.ts";
import { filterTextOf } from "./powerSearchFormat.ts";
import { Token, type TokenBehaviorProps, type TokenSize } from "./Token.ts";

// Copied from Astryx 0.7.35 `PowerSearch/PowerSearch.tsx`.
const styles = stylex.create({
  value: { fontWeight: fontWeightVars["--font-weight-bold"] },
});

const PHOTO_SIZE = 16;

/** What a token is handed, with Astryx's names and values. */
export interface PowerSearchTokenProps<M> extends TokenBehaviorProps<M> {
  readonly filter: PowerSearchFilter;
  /** The filter's field; its key is shown when the config has none. */
  readonly field: PowerSearchField | undefined;
  readonly operator: PowerSearchOperator | undefined;
  /** The longest text; the value gets what the field and operator leave. */
  readonly maxLength: number;
  readonly size?: TokenSize | undefined;
  readonly isDisabled?: boolean | undefined;
  /** The zone dates are read in, as `PowerSearch`'s. */
  readonly timezoneID?: string | undefined;
  /** The present, which a range relative to it needs to show its days. */
  readonly now?: DateTime.Utc | undefined;
}

export const PowerSearchTokenOmittedProps = {
  config: {
    rule: "out-of-scope",
    reason: "`field` and `operator` are all the token reads of it.",
  },
  onClick: { rule: "kit-owns-it", reason: "The kit `Button`'s `onPress`." },
} satisfies OmittedProps;

export const PowerSearchToken = <M>(
  h: Html.H<M>,
  {
    filter,
    field,
    operator,
    maxLength,
    timezoneID,
    now,
    ...token
  }: PowerSearchTokenProps<M>,
) => {
  const text = filterTextOf(filter, field, operator, {
    maxLength,
    timezoneID,
    now: Option.fromUndefinedOr(now),
  });
  const [entity, ...others] =
    filter.value.type === "entity_list" ? filter.value.value : [];
  return Token(h, {
    ...token,
    label: text.label,
    name: text.full,
    icon:
      entity?.photo !== undefined &&
      others.length === 0 &&
      Avatar(h, {
        props: { src: entity.photo },
        name: entity.label,
        size: PHOTO_SIZE,
      }),
    endContent:
      text.value !== undefined &&
      withStyleX(elementOf(h, "span"), styles.value).children(text.value),
  });
};
