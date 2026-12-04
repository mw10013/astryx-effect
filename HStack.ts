// Copyright (c) Meta Platforms, Inc. and affiliates.

/** Astryx's `HStack`, ported from Astryx 0.7.17 `HStack/HStack.tsx`. */

import type {
  StackCrossAlignment,
  StackMainAlignment,
} from "@astryxdesign/core/Stack/stack.stylex";
import type * as Html from "effect/ui/html/Html";

import type { ElementOf } from "./internal.ts";
import { Stack, type StackBaseProps, type StackElement } from "./Stack.ts";

export interface HStackProps<
  T extends StackElement = "div",
> extends StackBaseProps<T> {
  /** The main axis (`justify-content`). */
  readonly hAlign?: StackMainAlignment | undefined;
  /** The cross axis (`align-items`); Astryx's default is `stretch`. */
  readonly vAlign?: StackCrossAlignment | undefined;
  /** Alias for `hAlign`. */
  readonly justify?: StackMainAlignment | undefined;
  /** Alias for `vAlign`. */
  readonly align?: StackCrossAlignment | undefined;
}

/** A `Stack` in a row. Returns the builder, so the caller chains `.children(...)`. */
export const HStack = <M, T extends StackElement = "div">(
  h: Html.H<M>,
  { hAlign, vAlign, justify, align, ...props }: HStackProps<T> = {},
): ElementOf<M, T> =>
  Stack(h, {
    ...props,
    direction: "horizontal",
    hAlign: hAlign ?? justify,
    vAlign: vAlign ?? align,
  });

export { StackOmittedProps as HStackOmittedProps } from "./Stack.ts";
