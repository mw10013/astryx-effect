// Copyright (c) Meta Platforms, Inc. and affiliates.

import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Mount from "effect/ui/Mount";

import {
  resolveSnapPoint,
  type Sample,
  velocityAt,
  withSample,
} from "./gestureMath.ts";
import { gestureStream } from "./gestureStream.ts";
import { followPan } from "./panGesture.ts";
import { scrollOverflow } from "./ScrollOverflow.ts";

export const Pages = Schema.Literals(["item", "view"]);
type Pages = typeof Pages.Type;

export interface SnapPagingOptions {
  readonly pages?: Pages | undefined;
}

const nearest = (stops: readonly number[], target: number) =>
  stops.reduce(
    (best, stop) =>
      Math.abs(stop - target) < Math.abs(best - target) ? stop : best,
    0,
  );

const geometry = (row: HTMLElement) => {
  const style = getComputedStyle(row);
  const rtl = style.direction === "rtl";
  const sign = rtl ? -1 : 1;
  const start = Number(style.scrollPaddingInlineStart.replace("px", "")) || 0;
  const end = Number(style.scrollPaddingInlineEnd.replace("px", "")) || 0;
  const width = row.clientWidth - start - end;
  const travel = row.scrollWidth - row.clientWidth;
  const at = Math.abs(row.scrollLeft);
  const edge = rtl ? "right" : "left";
  const rect = row.getBoundingClientRect();
  const scale = rect.width / row.offsetWidth;
  const origin = rect[edge];
  const stops = [0];
  for (const slide of row.children) {
    const offset =
      at +
      (sign * (slide.getBoundingClientRect()[edge] - origin)) / scale -
      start;
    if (offset > 0.5 && offset < travel - 0.5) stops.push(offset);
  }
  const last = stops.at(-1) ?? 0;
  const previous = stops.at(-2);
  if (previous !== undefined && travel - last < (last - previous) / 2)
    stops.pop();
  if (travel > 0) stops.push(travel);
  const step = (from: number, distance: number) => {
    const to = nearest(stops, from + distance);
    if (Math.abs(to - from) > 0.5) return to;
    return distance > 0
      ? (stops.find((x) => x > from + 0.5) ?? travel)
      : (stops.findLast((x) => x < from - 0.5) ?? 0);
  };
  return { at, sign, width, stops, step };
};

export const pageByButton = (row: HTMLElement, distance: number) => {
  const { at, sign, step } = geometry(row);
  row.scrollTo({ left: sign * step(at, distance) });
};

const begin = (row: HTMLElement, pages: Pages) => {
  const { at, sign, width, stops, step } = geometry(row);
  const start = nearest(stops, at);
  const stride = pages === "view" ? width : 1;
  const before = step(start, -stride);
  const after = step(start, stride);
  const snapPoints = [before, start, after];
  const snap = row.style.scrollSnapType;
  row.style.scrollSnapType = "none";
  let position = at;
  const move = (distance: number) => {
    position = at + sign * distance;
    row.scrollTo({ left: sign * position, behavior: "instant" });
  };
  const finish = (velocity?: number) => {
    const target =
      velocity === undefined
        ? start
        : (snapPoints[
            resolveSnapPoint({
              snapPoints,
              start,
              position,
              velocity: sign * velocity,
              flickVelocity: 300,
            })
          ] ?? start);
    row.scrollTo({ left: sign * target });
    row.style.scrollSnapType = snap;
  };
  const scroll = (distance: number) => {
    const offset = Math.min(after, Math.max(before, at + sign * distance));
    move(sign * (offset - at));
  };
  const release = (speed: number) => {
    const span = position < start ? start - before : after - start;
    finish(Math.abs(position - at) < span / 10 ? 0 : speed);
  };
  return { move, finish, scroll, release };
};

const attach = (row: HTMLElement, initial: { readonly pages: Pages }) => {
  let pages = initial.pages;
  let drag: ReturnType<typeof begin> | undefined;
  let wheel: ReturnType<typeof begin> | undefined;
  let samples: readonly Sample[] = [];
  let timer = 0;
  const endWheel = () => {
    window.clearTimeout(timer);
    wheel?.release(velocityAt(samples, samples.at(-1)?.timeMs ?? 0).x);
    wheel = undefined;
    samples = [];
  };
  const scroll = (event: WheelEvent) => {
    if (
      event.ctrlKey ||
      event.deltaMode !== WheelEvent.DOM_DELTA_PIXEL ||
      event.defaultPrevented ||
      drag ||
      Math.abs(event.deltaX) <= Math.abs(event.deltaY) ||
      row.scrollWidth <= row.clientWidth
    )
      return;
    event.preventDefault();
    wheel ??= begin(row, pages);
    const distance = (samples.at(-1)?.x ?? 0) + event.deltaX;
    samples = withSample(samples, {
      x: distance,
      y: 0,
      timeMs: event.timeStamp,
    });
    wheel.scroll(distance);
    window.clearTimeout(timer);
    timer = window.setTimeout(endWheel, 100);
  };
  row.addEventListener("wheel", scroll, { passive: false });
  const pan = followPan(
    row,
    { axis: "x", pointers: ["touch", "pen"] },
    {
      onStart: () => {
        if (row.scrollWidth <= row.clientWidth) return "leave";
        endWheel();
        drag = begin(row, pages);
        return "take";
      },
      onMove: ({ x }) => drag?.move(-x),
      onEnd: ({ velocity }) => {
        drag?.finish(-velocity.x);
        drag = undefined;
      },
      onCancel: () => {
        drag?.finish();
        drag = undefined;
      },
    },
  );
  return {
    update: (args: typeof initial) => {
      pages = args.pages;
    },
    stop: () => {
      pan.stop();
      drag?.finish();
      endWheel();
      row.removeEventListener("wheel", scroll);
    },
  };
};

export const TrackSnapPaging = Mount.makeStream(
  "AstryxCarousel.SnapPaging",
  { args: { pages: Pages } },
  (row: HTMLDivElement, args, changes) =>
    Stream.merge(
      scrollOverflow(row),
      gestureStream<HTMLDivElement, typeof args, never>(
        row,
        args,
        changes,
        attach,
      ),
    ),
);
