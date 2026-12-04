// Copyright (c) Meta Platforms, Inc. and affiliates.

/** Astryx's `VStack`, ported from Astryx 0.7.17 `VStack/VStack.tsx`. */

import type {
  StackCrossAlignment,
  StackMainAlignment,
} from "@astryxdesign/core/Stack/stack.stylex";
import type * as Html from "effect/ui/html/Html";

import type { ElementOf } from "./internal.ts";
import { Stack, type StackBaseProps, type StackElement } from "./Stack.ts";

export interface VStackProps<
  T extends StackElement = "div",
> extends StackBaseProps<T> {
  /** The cross axis (`align-items`). */
  readonly hAlign?: StackCrossAlignment | undefined;
  /** The main axis (`justify-content`). */
  readonly vAlign?: StackMainAlignment | undefined;
  /** Alias for `vAlign`. */
  readonly justify?: StackMainAlignment | undefined;
  /** Alias for `hAlign`. */
  readonly align?: StackCrossAlignment | undefined;
}

/** A `Stack` in a column. Returns the builder, so the caller chains `.children(...)`. */
export const VStack = <M, T extends StackElement = "div">(
  h: Html.H<M>,
  { hAlign, vAlign, justify, align, ...props }: VStackProps<T> = {},
): ElementOf<M, T> =>
  Stack(h, {
    ...props,
    direction: "vertical",
    hAlign: hAlign ?? align,
    vAlign: vAlign ?? justify,
  });

export { StackOmittedProps as VStackOmittedProps } from "./Stack.ts";
