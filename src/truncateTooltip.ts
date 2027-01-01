// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * The tooltip with the whole text of cut-off text, after Astryx 0.7.35
 * `Text/TruncationTooltip.tsx` and `Text/useTruncation.ts`.
 *
 * The trigger of the kit's `Tooltip` is a button or a link, which a heading is
 * not, so a Mount listens on the element and opens it.
 */

import * as stylex from "@stylexjs/stylex";
import * as Effect from "effect/Effect";
import * as Queue from "effect/Queue";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Html from "effect/ui/html/Html";
import * as KitTooltip from "effect/ui/kit/Tooltip";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";

import { elementOf, layerGutter, withStyleX } from "./internal.ts";
import { scopeReads } from "./scope.ts";
import { TOOLTIP_GAP, tooltipLayer } from "./Tooltip.ts";

const styles = stylex.create({
  contents: { display: "contents" },
});

const HOVER_DELAY = 600;

const TruncateTooltipMessage = UiSchema.TaggedEnum({
  ShowedText: { text: Schema.String, anchor: Schema.String },
  HidText: {},
});

type Shown = Stream.Stream<typeof TruncateTooltipMessage.Type>;

const isCutOff = (element: HTMLElement) => {
  if (element.scrollWidth > element.offsetWidth) return true;
  const range = element.ownerDocument.createRange();
  range.selectNodeContents(element);
  const { bottom } = element.getBoundingClientRect();
  // A line clamp can clamp `scrollHeight` too, so the lines are measured.
  return [...range.getClientRects()].some(
    ({ top, height }) => height > 0 && top + height / 2 > bottom,
  );
};

/** Reports whether a clamped element clips its text as the box or its contents change. */
export const TrackTruncation = Mount.makeStream(
  "Text.TrackTruncation",
  {},
  (element: HTMLElement) =>
    Stream.callback<boolean>((queue) =>
      Effect.acquireRelease(
        Effect.sync(() => {
          const measure = () => {
            Queue.offerUnsafe(queue, isCutOff(element));
          };
          const size = new ResizeObserver(measure);
          const content = new MutationObserver(measure);
          size.observe(element);
          content.observe(element, {
            subtree: true,
            childList: true,
            characterData: true,
          });
          return { size, content };
        }),
        ({ size, content }) =>
          Effect.sync(() => {
            size.disconnect();
            content.disconnect();
          }),
      ),
    ).pipe(Stream.changes),
);

const WatchCutOffText = Mount.makeStream(
  "TruncateTooltip.WatchCutOffText",
  {},
  (node: HTMLElement) => {
    const anchor = node.dataset.tooltipAnchor;
    const element =
      anchor === undefined
        ? node.parentElement
        : node.ownerDocument.querySelector(`#${CSS.escape(anchor)}`);
    if (element === null) return Stream.empty;
    const hide: Shown = Stream.succeed(TruncateTooltipMessage.HidText());
    const show: Shown = Stream.suspend(() =>
      node.dataset.tooltipText !== undefined ||
      (element instanceof HTMLElement && isCutOff(element))
        ? Stream.succeed(
            TruncateTooltipMessage.ShowedText({
              text:
                node.dataset.tooltipText ??
                [...element.childNodes]
                  .filter((child) => child !== node)
                  .map((child) => child.textContent ?? "")
                  .join(""),
              anchor: element.id,
            }),
          )
        : Stream.empty,
    );
    let wasOpenAtPress = false;
    // WebKit reports a tap's `click` as a mouse's, so the press before it says.
    let pressedWith = "";
    const focusTarget = element.closest("button,a[href]") ?? element;
    const on = <K extends keyof HTMLElementEventMap>(
      type: K,
      target: Element = element,
    ) => Stream.fromEventListener<HTMLElementEventMap[K]>(target, type);
    return Stream.mergeAll(
      [
        on("pointerenter").pipe(
          Stream.filter(({ pointerType }) => pointerType !== "touch"),
          Stream.map(() =>
            Stream.fromEffect(Effect.sleep(HOVER_DELAY)).pipe(
              Stream.flatMap(() => show),
            ),
          ),
        ),
        on("pointerleave").pipe(
          Stream.filter(({ pointerType }) => pointerType !== "touch"),
          Stream.map(() => hide),
        ),
        on("pointerdown").pipe(
          Stream.map(({ pointerType }) => {
            pressedWith = pointerType;
            wasOpenAtPress = node.childElementCount > 0;
            return hide;
          }),
        ),
        on("click").pipe(
          Stream.filter(
            ({ detail }) =>
              detail > 0 &&
              (pressedWith === "touch" ||
                (anchor !== undefined && pressedWith === "pen")) &&
              !wasOpenAtPress &&
              node.dataset.hoverOnly === undefined,
          ),
          Stream.map(() => show),
        ),
        on("focusin", focusTarget).pipe(
          Stream.filter(
            ({ target }) =>
              target instanceof Element && target.matches(":focus-visible"),
          ),
          Stream.map(() => show),
        ),
        on("focusout", focusTarget).pipe(Stream.map(() => hide)),
      ],
      { concurrency: "unbounded" },
    ).pipe(Stream.switchMap((next) => next));
  },
);

const TruncateTooltipSide = Schema.Literals([
  "top",
  "bottom",
  "inline-start",
  "inline-end",
]);

export const TruncateTooltip = Html.component({
  name: "AstryxTruncateTooltip",
  props: Schema.Struct({
    side: TruncateTooltipSide,
    text: Schema.optional(Schema.String),
    anchor: Schema.optional(Schema.String),
    hoverOnly: Schema.optional(Schema.Boolean),
  }),
  model: Schema.Struct({
    shown: Schema.NullOr(
      Schema.Struct({ text: Schema.String, anchor: Schema.String }),
    ),
  }),
  message: TruncateTooltipMessage,
  reads: scopeReads,
  restore: false,
}).make({
  init: () => ({ shown: null }),
  update: {
    ShowedText: ($, { text, anchor }) =>
      $.evolve({ shown: () => ({ text, anchor }) }),
    HidText: ($) => $.evolve({ shown: () => null }),
  },
  view: (h, { shown }) =>
    withStyleX(elementOf(h, "span"), styles.contents)
      .attr("aria-hidden", "true")
      .attr("data-tooltip-text", h.props.text)
      .attr("data-tooltip-anchor", h.props.anchor)
      .attr("data-hover-only", h.props.hoverOnly ? "" : undefined)
      .onMount(WatchCutOffText())
      .children(
        shown !== null &&
          KitTooltip.Tooltip(h, {
            props: {
              open: true,
              anchor: shown.anchor,
              side: h.props.side,
              sideOffset: TOOLTIP_GAP,
              collisionPadding: layerGutter(h.reads.scope),
              disableHoverablePopup: true,
            },
            onEmit: {
              RequestedOpen: () => undefined,
              RequestedClose: () => TruncateTooltipMessage.HidText(),
            },
            view: (tooltip) =>
              tooltipLayer(h, tooltip, h.props.text ?? shown.text),
          }),
      ),
});
