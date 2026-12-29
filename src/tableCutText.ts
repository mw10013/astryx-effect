// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Shows the whole text of a `Table`'s cut cells: a body cell's under a resting
 * pointer, and a heading's while a control in it has the keyboard's focus, as
 * Astryx 0.7.35 `Text/cutTextOnKeyboardFocus.tsx` does. One tip serves the
 * whole table. The kit's `Tooltip` triggers only on a button or a link.
 */

import * as stylex from "@stylexjs/stylex";
import * as Effect from "effect/Effect";
import * as Queue from "effect/Queue";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Component from "effect/ui/Component";
import * as Html from "effect/ui/html/Html";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";

import { elementOf, withStyleX, withThemeProps } from "./internal.ts";
import { EdgePixels, scopeReads } from "./scope.ts";
import { TOOLTIP_GAP, tooltipSurface } from "./Tooltip.ts";

export const CUT_TEXT = "data-table-cut-text";

const HOVER_DELAY = "600 millis";
const EDGE = 8;

const styles = stylex.create({
  contents: { display: "contents" },
  tip: {
    position: "fixed",
    inset: "auto",
    margin: 0,
    borderWidth: 0,
    borderStyle: "none",
    width: "max-content",
    pointerEvents: "none",
  },
});

const CutText = Schema.Struct({
  text: Schema.String,
  left: Schema.Number,
  right: Schema.Number,
  top: Schema.Number,
  bottom: Schema.Number,
});

const CutTextMessage = UiSchema.TaggedEnum({
  Found: { cut: CutText, isAtOnce: Schema.Boolean },
  Left: {},
});
type CutTextMessage = typeof CutTextMessage.Type;

const cutIn = (area: Element): typeof CutText.Type | null => {
  const labels = [
    ...(area.hasAttribute(CUT_TEXT) ? [area] : []),
    ...area.querySelectorAll(`[${CUT_TEXT}]`),
  ];
  const cut = labels.find((label) => label.scrollWidth > label.clientWidth);
  const text = cut?.textContent.trim();
  if (cut === undefined || text === undefined || text === "") return null;
  const { left, right, top, bottom } = cut.getBoundingClientRect();
  return { text, left, right, top, bottom };
};

const FindCutText = Mount.makeStream(
  "AstryxTable.FindCutText",
  {},
  (anchor: HTMLElement) =>
    Stream.callback<CutTextMessage>((queue) =>
      Effect.acquireRelease(
        Effect.sync(() => {
          const listening = new AbortController();
          const { signal } = listening;
          const table = anchor
            .closest("[data-scroll-content]")
            ?.querySelector("table");
          const send = (message: CutTextMessage) => {
            Queue.offerUnsafe(queue, message);
          };
          const show = (area: Element, isAtOnce: boolean) => {
            const cut = cutIn(area);
            send(
              cut === null
                ? CutTextMessage.Left()
                : CutTextMessage.Found({ cut, isAtOnce }),
            );
          };
          let isKeyboard = false;
          const leave = () => {
            send(CutTextMessage.Left());
          };
          table?.addEventListener(
            "pointerover",
            ({ target, pointerType }) => {
              const cell =
                pointerType === "mouse" && target instanceof Element
                  ? target.closest("td")
                  : null;
              if (cell === null || cell.closest("table") !== table) leave();
              else show(cell, false);
            },
            { signal },
          );
          table?.addEventListener("pointerleave", leave, { signal });
          table?.addEventListener(
            "focusin",
            ({ target }) => {
              if (!isKeyboard || !(target instanceof Element)) return;
              const heading = target.closest("th");
              if (heading !== null && target.matches(":focus-visible"))
                show(heading, true);
            },
            { signal },
          );
          table?.addEventListener("focusout", leave, { signal });
          window.addEventListener(
            "keydown",
            (event) => {
              isKeyboard = true;
              if (event.key === "Escape") leave();
            },
            { signal, capture: true },
          );
          window.addEventListener(
            "pointerdown",
            () => {
              isKeyboard = false;
              leave();
            },
            { signal, capture: true },
          );
          window.addEventListener("scroll", leave, {
            signal,
            capture: true,
            passive: true,
          });
          return listening;
        }),
        (listening) =>
          Effect.sync(() => {
            listening.abort();
          }),
      ),
    ).pipe(
      Stream.switchMap((message) =>
        message._tag === "Found" && !message.isAtOnce
          ? Stream.fromEffect(
              Effect.delay(Effect.succeed(message), HOVER_DELAY),
            )
          : Stream.succeed(message),
      ),
    ),
);

const PlaceTip = Mount.make(
  "AstryxTable.PlaceTip",
  { args: { cut: CutText, inset: Schema.optional(EdgePixels) } },
  (tip: HTMLElement, { cut: { left, right, top, bottom }, inset }) =>
    Effect.sync(() => {
      const leftEdge = EDGE + (inset?.left ?? 0);
      const topEdge = EDGE + (inset?.top ?? 0);
      const rightEdge = window.innerWidth - EDGE - (inset?.right ?? 0);
      const bottomEdge = window.innerHeight - EDGE - (inset?.bottom ?? 0);
      tip.showPopover();
      const box = tip.getBoundingClientRect();
      const isRtl = getComputedStyle(tip).direction === "rtl";
      const start = isRtl ? right - box.width : left;
      const above = top - TOOLTIP_GAP - box.height;
      const beside = above >= topEdge ? above : bottom + TOOLTIP_GAP;
      tip.style.left = `${String(Math.max(leftEdge, Math.min(start, rightEdge - box.width)))}px`;
      tip.style.top = `${String(Math.max(topEdge, Math.min(beside, bottomEdge - box.height)))}px`;
    }).pipe(Effect.as(Component.noop)),
);

export const CutTextTip = Html.component({
  name: "AstryxTableCutText",
  model: Schema.Struct({ cut: Schema.NullOr(CutText) }),
  message: CutTextMessage,
  reads: scopeReads,
  restore: false,
}).make({
  init: () => ({ cut: null }),
  update: {
    Found: (_, { cut }) => ({ cut }),
    Left: ({ model }) => (model.cut === null ? model : { cut: null }),
  },
  view: (h, { cut }) =>
    withStyleX(elementOf(h, "div"), styles.contents).children(
      h.span.key("anchor").attr("hidden", "").onMount(FindCutText()),
      cut !== null &&
        withStyleX(withThemeProps(elementOf(h, "div"), "tooltip", {}), [
          tooltipSurface,
          styles.tip,
        ])
          .key(`${cut.text}-${String(cut.left)}-${String(cut.top)}`)
          .attr("popover", "manual")
          .attr("aria-hidden", "true")
          .onMount(PlaceTip({ cut, inset: h.reads.scope?.layerInset }))
          .children(cut.text),
    ),
});
