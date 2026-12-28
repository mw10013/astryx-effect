// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `ChatTokenizedText`, ported from Astryx 0.7.35
 * `Chat/ChatTokenizedText.tsx`: a message's text with each token's `value`
 * drawn as a `Badge`. The styles are copied, since Astryx keeps them private.
 *
 * A token is data, `ChatToken`, so its icon is a name. `renderToken` draws a
 * token another way, where Astryx's token carries its own `render`.
 *
 * Where two values start alike the longer wins; Astryx takes the one listed
 * first, which cuts `@anabel` after `@ana`.
 */

import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

import { Badge } from "./Badge.ts";
import { type ChatToken, splitTokens } from "./chatToken.ts";
import { Icon } from "./Icon.ts";
import type { IconName } from "./icons.ts";
import {
  elementOf,
  type ElementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";

export { ChatToken } from "./chatToken.ts";

// Copied from Astryx 0.7.35 `Chat/ChatTokenizedText.tsx`.
const styles = stylex.create({
  root: {
    display: "inline",
  },
  token: {
    display: "inline-flex",
    alignItems: "center",
    height: "1lh",
    verticalAlign: "top",
  },
});

export interface ChatTokenizedTextProps<M, R = never> {
  /** The tokens to find in the text, each by its `value`. */
  readonly tokens?: readonly ChatToken[] | undefined;
  /** Draws a token, such as one with a hover card; a `Badge` by default. */
  readonly renderToken?: ((token: ChatToken) => View.Input<M, R>) | undefined;
  /** StyleX styles merged after the text's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const ChatTokenizedTextOmittedProps = {
  children: {
    rule: "kit-owns-it",
    reason: "The third argument is the text.",
  },
} satisfies OmittedProps;

/** `text` with its tokens drawn inline. Returns the root's builder. */
export const ChatTokenizedText = <M, R = never>(
  h: Html.H<M>,
  props: ChatTokenizedTextProps<M, R>,
  text: string,
): ElementOf<M, "span", R> => {
  const badge = ({ label, variant, icon }: ChatToken) =>
    Badge(h, {
      label,
      variant,
      icon:
        icon === undefined
          ? undefined
          : Icon(h, { icon: icon as IconName, size: "xsm" }),
    });
  return withStyleX(
    withThemeProps(elementOf(h, "span"), "chat-tokenized-text", {}),
    [styles.root, props.xstyle],
  ).children(
    splitTokens(text, props.tokens ?? []).map((part) =>
      typeof part === "string"
        ? part
        : withStyleX(elementOf(h, "span"), styles.token).children(
            props.renderToken === undefined
              ? badge(part)
              : props.renderToken(part),
          ),
    ),
  );
};
