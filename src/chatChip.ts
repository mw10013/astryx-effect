/** The look of a token's chip in a chat composer's editor: `Badge`'s. */

import * as stylex from "@stylexjs/stylex";

import { badgeClasses } from "./Badge.ts";
import type { ChipLook } from "./chatEditorDom.ts";
import type { ChatToken } from "./chatToken.ts";
import { iconBoxClass } from "./Icon.ts";
import { type IconName, themeGlyphOf } from "./icons.ts";
import { classOf } from "./internal.ts";
import { type Scope, scopeOf, withScope } from "./scope.ts";

// Copied from Astryx 0.7.35 `Chat/ChatComposerInput.tsx`.
export const chipStyles = stylex.create({
  token: {
    display: "inline-flex",
    alignItems: "center",
    height: "1lh",
    verticalAlign: "top",
    maxWidth: "100%",
    cursor: "default",
  },
});

const looks = new WeakMap<Scope, (token: ChatToken) => ChipLook>();

/** How a chip looks in the theme around `h`: one function for each theme. */
export const chipLookOf = (h: object): ((token: ChatToken) => ChipLook) => {
  const scope = scopeOf(h);
  const known = looks.get(scope);
  if (known !== undefined) return known;
  const owner = withScope({}, scope);
  const lookOf = ({ variant, icon }: ChatToken): ChipLook => ({
    chip: classOf(chipStyles.token),
    ...badgeClasses(variant),
    icon: iconBoxClass("xsm"),
    glyph:
      icon === undefined
        ? undefined
        : (themeGlyphOf(owner, icon as IconName, { size: "xsm" }) ?? undefined),
  });
  looks.set(scope, lookOf);
  return lookOf;
};
