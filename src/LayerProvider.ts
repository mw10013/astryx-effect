// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's viewport inset provider for popups and toasts.
 *
 * Unlike Astryx's:
 * - It draws elements around the content, so keep it outside a list or a
 *   container styled by direct-child selectors.
 * - The lengths are measured once, there, for all popups, and a percentage
 *   counts as none.
 * - An inner provider keeps the outer inset on the edges it leaves out.
 * - A `Selector`'s list opens beside its trigger, not over it.
 * - Toasts need a `ToastViewport` inside it.
 * - An app's own component inside it needs `reads: scopeReads`.
 */

import * as stylex from "@stylexjs/stylex";
import * as Effect from "effect/Effect";
import * as Queue from "effect/Queue";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Html from "effect/ui/html/Html";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import { elementOf, type OmittedProps, withStyleX } from "./internal.ts";
import { type LayerInset, layerInsetStyle } from "./layerInset.ts";
import { EdgePixels, ScopeProvider } from "./scope.ts";

export type { LayerInset } from "./layerInset.ts";

const styles = stylex.create({
  contents: { display: "contents" },
  // `display: contents` lets us read computed padding without adding a layout
  // box.
  lengths: {
    display: "contents",
    paddingBlockStart: "var(--astryx-layer-inset-block-start, 0px)",
    paddingBlockEnd: "var(--astryx-layer-inset-block-end, 0px)",
    paddingInlineStart: "var(--astryx-layer-inset-inline-start, 0px)",
    paddingInlineEnd: "var(--astryx-layer-inset-inline-end, 0px)",
  },
  box: {
    boxSizing: "content-box",
    position: "fixed",
    top: 0,
    left: 0,
    width: 0,
    height: 0,
    visibility: "hidden",
    // A scaled box is measured unscaled, and gives nothing to scroll to.
    transform: "scale(0)",
  },
  topLeft: { paddingTop: "inherit", paddingLeft: "inherit" },
  bottomRight: { paddingBottom: "inherit", paddingRight: "inherit" },
});

const isNone = ({ top, right, bottom, left }: EdgePixels) =>
  top + right + bottom + left === 0;

const LayerProviderMessage = UiSchema.TaggedEnum({
  MeasuredInset: { edges: EdgePixels },
});

/** Computed padding on `display: contents` retains percentages. */
const pixelsOf = (length: string): number =>
  Number(length.replace("px", "")) || 0;

const MeasureInset = Mount.makeStream(
  "LayerProvider.MeasureInset",
  {},
  (lengths: HTMLElement) =>
    Stream.callback<EdgePixels>((queue) =>
      Effect.acquireRelease(
        Effect.sync(() => {
          const measure = () => {
            const style = getComputedStyle(lengths);
            Queue.offerUnsafe(queue, {
              top: pixelsOf(style.paddingTop),
              right: pixelsOf(style.paddingRight),
              bottom: pixelsOf(style.paddingBottom),
              left: pixelsOf(style.paddingLeft),
            });
          };
          const sizes = new ResizeObserver(measure);
          for (const box of lengths.children)
            sizes.observe(box, { box: "border-box" });
          measure();
          return sizes;
        }),
        (sizes) =>
          Effect.sync(() => {
            sizes.disconnect();
          }),
      ),
    ).pipe(Stream.changes),
);

const HeldLayerProvider = Html.component({
  name: "AstryxLayerProvider",
  model: Schema.Struct({ edges: Schema.NullOr(EdgePixels) }),
  message: LayerProviderMessage,
  restore: false,
}).make({
  init: () => ({ edges: null }),
  update: (_$, { edges }) => ({ edges }),
  parts: (p, { edges }) => ({
    edges,
    lengths: p.part("div", (b) =>
      b
        .attr("aria-hidden", "true")
        .onMount(
          MeasureInset().pipe(
            Mount.map((read) =>
              LayerProviderMessage.MeasuredInset({ edges: read }),
            ),
          ),
        ),
    ),
  }),
});

export interface LayerProviderProps<M, R = never> {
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

export const LayerProvider = <M, R = never>(
  h: Html.H<M>,
  { key, inset = {}, view }: LayerProviderProps<M, R>,
) =>
  HeldLayerProvider(h, {
    ...(key === undefined ? {} : { key }),
    view: ({ lengths, edges }) =>
      withStyleX(
        elementOf(h, "div"),
        styles.contents,
        layerInsetStyle(inset),
      ).children(
        ScopeProvider(h, {
          patch:
            edges === null
              ? {}
              : { layerInset: isNone(edges) ? undefined : edges },
          view,
        }),
        withStyleX(lengths(elementOf(h, "div")), styles.lengths).children(
          withStyleX(elementOf(h, "div"), [styles.box, styles.topLeft]),
          withStyleX(elementOf(h, "div"), [styles.box, styles.bottomRight]),
        ),
      ),
  });
