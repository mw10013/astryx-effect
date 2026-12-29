// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `LayerProvider`, ported from Astryx 0.7.35 `Layer/LayerProvider.tsx`:
 * the room that bars floating over the viewport's edges take, which popups and
 * toasts then keep clear of.
 *
 * Content is `view: (h) => …`, because the `h` it is given carries the inset to
 * the popups. Put a `ToastViewport` inside it.
 *
 * It draws a `display: contents` element, where Astryx draws none: the CSS
 * lengths are read there, once for all popups. A popup open in the first render
 * moves clear once they are read.
 *
 * A provider inside another keeps the outer inset on the edges it leaves out,
 * where Astryx's drops them.
 *
 * Inside an inset, a `Selector`'s list opens beside its trigger, not over it:
 * the kit has no gutter to set for a list over the value.
 */

import * as stylex from "@stylexjs/stylex";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Html from "effect/ui/html/Html";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import { elementOf, type OmittedProps, withStyleX } from "./internal.ts";
import { LayerInset, layerInsetStyle } from "./layerInset.ts";
import { readsOfLook } from "./pageLook.ts";
import { EdgePixels, ScopeProvider } from "./scope.ts";

export type { LayerInset } from "./layerInset.ts";

const styles = stylex.create({
  // The padding draws nothing. The browser resolves it to pixels, and to left
  // and right by the direction of the text.
  root: {
    display: "contents",
    paddingBlockStart: "var(--astryx-layer-inset-block-start, 0px)",
    paddingBlockEnd: "var(--astryx-layer-inset-block-end, 0px)",
    paddingInlineStart: "var(--astryx-layer-inset-inline-start, 0px)",
    paddingInlineEnd: "var(--astryx-layer-inset-inline-end, 0px)",
  },
});

const isNone = ({ top, right, bottom, left }: EdgePixels) =>
  top + right + bottom + left === 0;

const LayerProviderMessage = UiSchema.TaggedEnum({
  MeasuredInset: { edges: EdgePixels },
});

/** A percentage, which stays one here, counts as none. */
const pixelsOf = (length: string): number =>
  Number(length.replace("px", "")) || 0;

const MeasureInset = Mount.makeStream(
  "LayerProvider.MeasureInset",
  { args: { inset: LayerInset } },
  (root: HTMLElement, _args, changes) => {
    const read = (): EdgePixels => {
      const style = getComputedStyle(root);
      return {
        top: pixelsOf(style.paddingTop),
        right: pixelsOf(style.paddingRight),
        bottom: pixelsOf(style.paddingBottom),
        left: pixelsOf(style.paddingLeft),
      };
    };
    return readsOfLook(root, read).pipe(
      Stream.merge(
        Stream.merge(changes, Stream.fromEventListener(window, "resize")).pipe(
          Stream.map(read),
        ),
      ),
      Stream.changes,
    );
  },
);

const HeldLayerProvider = Html.component({
  name: "AstryxLayerProvider",
  props: Schema.Struct({ inset: LayerInset }),
  model: Schema.Struct({ edges: Schema.NullOr(EdgePixels) }),
  message: LayerProviderMessage,
  restore: false,
}).make({
  init: () => ({ edges: null }),
  update: (_$, { edges }) => ({ edges }),
  parts: (p, { edges }) => ({
    edges,
    root: p.part("div", (b) =>
      b.onMount(
        MeasureInset({ inset: p.props.inset }).pipe(
          Mount.map((read) =>
            LayerProviderMessage.MeasuredInset({ edges: read }),
          ),
        ),
      ),
    ),
  }),
});

export interface LayerProviderProps<M, R = never> {
  /** Tells two `LayerProvider`s in one view apart. */
  readonly key?: string | undefined;
  /**
   * The room a bar floating over each viewport edge takes, in pixels or as a
   * CSS length, such as `calc(3rem + 1px)` or `var(--bar)`, but no percentage.
   * Popups keep it on top of their own gutter, and a `ToastViewport` moves in
   * by it.
   */
  readonly inset?: LayerInset | undefined;
  /** Draws the content with the `h` it is given, which carries the inset. */
  readonly view: (h: Html.H<M>) => View.Content<M, R>;
}

export const LayerProviderOmittedProps = {
  children: {
    rule: "react-runtime",
    reason: "`view` draws the content: its `h` carries the inset.",
  },
  toast: {
    rule: "kit-owns-it",
    reason:
      "`ToastViewport`, which holds the kit's provider, takes `position`, `maxVisible` and `inset` itself.",
  },
} satisfies OmittedProps;

/** Draws `view` with its popups and toasts clear of `inset`. */
export const LayerProvider = <M, R = never>(
  h: Html.H<M>,
  { key, inset = {}, view }: LayerProviderProps<M, R>,
) =>
  HeldLayerProvider(h, {
    ...(key === undefined ? {} : { key }),
    props: { inset },
    view: ({ root, edges }) =>
      withStyleX(
        root(elementOf(h, "div")),
        [styles.root],
        layerInsetStyle(inset),
      ).children(
        ScopeProvider(h, {
          patch:
            edges === null
              ? {}
              : { layerInset: isNone(edges) ? undefined : edges },
          view,
        }),
      ),
  });
