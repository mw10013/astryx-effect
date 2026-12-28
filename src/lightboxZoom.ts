// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * `Lightbox`'s zoom. The geometry is from Astryx 0.7.35
 * `Lightbox/zoomStage.ts`, and the keys from `Lightbox/Lightbox.tsx`. The
 * zoom and the pan are in the Model, and a Mount on the photo's box reports
 * the photo's place and the gestures.
 */

import * as Effect from "effect/Effect";
import * as Queue from "effect/Queue";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Html from "effect/ui/html/Html";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";

const Point = Schema.Struct({ x: Schema.Number, y: Schema.Number });
type Point = typeof Point.Type;

/** The photo's offset from its fitted place, and its scale from that size. */
const ZoomTransform = Schema.Struct({ ...Point.fields, scale: Schema.Number });
export type ZoomTransform = typeof ZoomTransform.Type;

const ZoomGeometry = Schema.Struct({
  /** The stage's size, in pixels. */
  width: Schema.Number,
  height: Schema.Number,
  /** The fitted photo's box in the stage. */
  fit: Schema.Struct({
    ...Point.fields,
    width: Schema.Number,
    height: Schema.Number,
  }),
  maxScale: Schema.Number,
  /** The zoom a double tap goes to. */
  doubleTapScale: Schema.Number,
});
export type ZoomGeometry = typeof ZoomGeometry.Type;

export const FITTED: ZoomTransform = { x: 0, y: 0, scale: 1 };
const ZOOM_STEP = 2;
const MAX_PIXEL_ZOOM = 6;
const PAN_STEP = 50;

export const isZoomed = ({ scale }: ZoomTransform) => scale > 1.001;

/** The limits for a photo `naturalWidth` image pixels wide. */
export const geometryOf = (
  { width, height, fit }: Pick<ZoomGeometry, "width" | "height" | "fit">,
  naturalWidth: number,
  devicePixelRatio: number,
): ZoomGeometry => {
  const isDrawn = fit.width > 0 && fit.height > 0;
  const doubleTapScale = isDrawn
    ? Math.max(ZOOM_STEP, width / fit.width, height / fit.height)
    : ZOOM_STEP;
  return {
    width,
    height,
    fit,
    doubleTapScale,
    maxScale: isDrawn
      ? Math.max(
          doubleTapScale,
          (MAX_PIXEL_ZOOM * naturalWidth) / (fit.width * devicePixelRatio),
        )
      : doubleTapScale,
  };
};

const restOnAxis = (
  offset: number,
  stageSize: number,
  fitStart: number,
  size: number,
) =>
  size <= stageSize
    ? (stageSize - size) / 2 - fitStart
    : Math.min(0 - fitStart, Math.max(stageSize - size - fitStart, offset));

/** The nearest place with no gap at an edge, or centred where it fits. */
export const resting = (
  { width, height, fit }: ZoomGeometry,
  { x, y, scale }: ZoomTransform,
): ZoomTransform =>
  isZoomed({ x, y, scale })
    ? {
        x: restOnAxis(x, width, fit.x, fit.width * scale),
        y: restOnAxis(y, height, fit.y, fit.height * scale),
        scale,
      }
    : FITTED;

/** Shows at `to` the photo's point under `from`, at `scale` within limits. */
export const moved = (
  geometry: ZoomGeometry,
  transform: ZoomTransform,
  from: Point,
  to: Point,
  scale: number,
): ZoomTransform => {
  const { fit, maxScale } = geometry;
  const next = Math.min(maxScale, Math.max(1, scale));
  const ratio = next / transform.scale;
  return resting(geometry, {
    x: to.x - fit.x - (from.x - fit.x - transform.x) * ratio,
    y: to.y - fit.y - (from.y - fit.y - transform.y) * ratio,
    scale: next,
  });
};

/**
 * The same photo after the stage resizes: the point at its centre stays
 * there, at the size it had on screen.
 */
export const resized = (
  before: ZoomGeometry,
  after: ZoomGeometry,
  transform: ZoomTransform,
): ZoomTransform => {
  if (!isZoomed(transform) || !(after.fit.width > 0)) return FITTED;
  const scale = Math.min(
    after.maxScale,
    Math.max(1, (transform.scale * before.fit.width) / after.fit.width),
  );
  const u =
    (before.width / 2 - before.fit.x - transform.x) /
    (transform.scale * before.fit.width);
  const v =
    (before.height / 2 - before.fit.y - transform.y) /
    (transform.scale * before.fit.height);
  return resting(after, {
    x: after.width / 2 - after.fit.x - u * after.fit.width * scale,
    y: after.height / 2 - after.fit.y - v * after.fit.height * scale,
    scale,
  });
};

const LightboxZoomMessage = UiSchema.TaggedEnum({
  MeasuredPhoto: { geometry: ZoomGeometry },
  /** A pinch, a drag or a scroll, by one input event's travel. */
  MovedPhoto: { from: Point, to: Point, factor: Schema.Number },
  DoublePressedPhoto: { point: Point, isTouch: Schema.Boolean },
  PressedZoom: {},
  PressedZoomIn: {},
  PressedZoomOut: {},
  PressedPan: { x: Schema.Number, y: Schema.Number },
  ChangedItem: {},
});

/** Marks the photo's box while it is zoomed, for the Mount to read. */
const ZOOMED = "data-zoomed";

const TAP_MS = 300;
const TAP_TRAVEL = 10;
const TAP_GAP = 40;
const LINE_HEIGHT = 16;

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const middle = (a: Point, b: Point) => ({
  x: (a.x + b.x) / 2,
  y: (a.y + b.y) / 2,
});

const WatchPhoto = Mount.makeStream(
  "Lightbox.WatchPhoto",
  {},
  (stage: HTMLElement) =>
    Stream.callback<typeof LightboxZoomMessage.Type>((queue) =>
      Effect.acquireRelease(
        Effect.sync(() => {
          const controller = new AbortController();
          const { signal } = controller;
          const photo = stage.querySelector("img");
          const send = (message: typeof LightboxZoomMessage.Type) => {
            Queue.offerUnsafe(queue, message);
          };
          const pointOf = (event: MouseEvent): Point => {
            const { left, top } = stage.getBoundingClientRect();
            return { x: event.clientX - left, y: event.clientY - top };
          };
          const canPan = () => stage.hasAttribute(ZOOMED);

          const observer = new ResizeObserver(() => {
            if (photo === null || photo.naturalWidth === 0) return;
            send(
              LightboxZoomMessage.MeasuredPhoto({
                geometry: geometryOf(
                  {
                    width: stage.clientWidth,
                    height: stage.clientHeight,
                    fit: {
                      x: photo.offsetLeft,
                      y: photo.offsetTop,
                      width: photo.offsetWidth,
                      height: photo.offsetHeight,
                    },
                  },
                  photo.naturalWidth,
                  window.devicePixelRatio,
                ),
              }),
            );
          });
          observer.observe(stage);
          if (photo !== null) observer.observe(photo);

          const pointers = new Map<number, Point>();
          let press = { at: 0, point: { x: 0, y: 0 }, isAlone: false };
          let lastTap = { at: -TAP_MS, point: { x: 0, y: 0 } };
          let isTouch = false;

          stage.addEventListener(
            "pointerdown",
            (event) => {
              if (event.pointerType === "mouse" && event.button !== 0) return;
              const point = pointOf(event);
              isTouch = event.pointerType === "touch";
              pointers.set(event.pointerId, point);
              press = {
                at: event.timeStamp,
                point,
                isAlone: pointers.size === 1,
              };
              if (canPan() || pointers.size > 1) {
                for (const id of pointers.keys()) stage.setPointerCapture(id);
              }
            },
            { signal },
          );
          // The page around the stage, since the swipe captures the pointer
          // there, which sends it the double-click too.
          const page = stage.parentElement ?? stage;
          page.addEventListener(
            "pointermove",
            (event) => {
              const before = pointers.get(event.pointerId);
              if (before === undefined) return;
              const point = pointOf(event);
              pointers.set(event.pointerId, point);
              const other = [...pointers].find(
                ([id]) => id !== event.pointerId,
              )?.[1];
              if (other !== undefined) {
                send(
                  LightboxZoomMessage.MovedPhoto({
                    from: middle(before, other),
                    to: middle(point, other),
                    factor:
                      distance(point, other) /
                      Math.max(1, distance(before, other)),
                  }),
                );
              } else if (canPan()) {
                send(
                  LightboxZoomMessage.MovedPhoto({
                    from: before,
                    to: point,
                    factor: 1,
                  }),
                );
              }
            },
            { signal },
          );
          const release = (event: PointerEvent) => {
            if (!pointers.delete(event.pointerId)) return;
            const point = pointOf(event);
            const isTap =
              event.type === "pointerup" &&
              isTouch &&
              press.isAlone &&
              event.timeStamp - press.at < TAP_MS &&
              distance(point, press.point) < TAP_TRAVEL;
            if (!isTap) return;
            if (
              event.timeStamp - lastTap.at < TAP_MS &&
              distance(point, lastTap.point) < TAP_GAP
            ) {
              lastTap = { at: -TAP_MS, point };
              send(
                LightboxZoomMessage.DoublePressedPhoto({
                  point,
                  isTouch: true,
                }),
              );
            } else {
              lastTap = { at: event.timeStamp, point };
            }
          };
          page.addEventListener("pointerup", release, { signal });
          page.addEventListener("pointercancel", release, { signal });
          page.addEventListener(
            "dblclick",
            (event) => {
              const point = pointOf(event);
              // A finger's double tap is `release`'s. A point below the stage
              // is on the caption.
              if (isTouch || point.y > stage.clientHeight) return;
              send(
                LightboxZoomMessage.DoublePressedPhoto({
                  point,
                  isTouch: false,
                }),
              );
            },
            { signal },
          );
          stage.addEventListener(
            "wheel",
            (event) => {
              // A trackpad's pinch is a wheel with `ctrlKey`.
              if (!event.ctrlKey && !canPan()) return;
              event.preventDefault();
              const from = pointOf(event);
              const unit =
                event.deltaMode === WheelEvent.DOM_DELTA_LINE ? LINE_HEIGHT : 1;
              send(
                LightboxZoomMessage.MovedPhoto(
                  event.ctrlKey
                    ? {
                        from,
                        to: from,
                        factor: Math.exp((-event.deltaY * unit) / 100),
                      }
                    : {
                        from,
                        to: {
                          x: from.x - event.deltaX * unit,
                          y: from.y - event.deltaY * unit,
                        },
                        factor: 1,
                      },
                ),
              );
            },
            { signal, passive: false },
          );
          return { controller, observer };
        }),
        ({ controller, observer }) =>
          Effect.sync(() => {
            controller.abort();
            observer.disconnect();
          }),
      ),
    ),
);

const LightboxZoomModel = Schema.Struct({
  geometry: Schema.NullOr(ZoomGeometry),
  transform: ZoomTransform,
  /** The last change was a jump, which the photo eases to. */
  isEased: Schema.Boolean,
  /** The zoom has changed since the item showed, so it is announced. */
  isAnnounced: Schema.Boolean,
});

const FRESH: typeof LightboxZoomModel.Type = {
  geometry: null,
  transform: FITTED,
  isEased: false,
  isAnnounced: false,
};

const PANS: Readonly<Record<string, Point | undefined>> = {
  ArrowLeft: { x: PAN_STEP, y: 0 },
  ArrowRight: { x: -PAN_STEP, y: 0 },
  ArrowUp: { x: 0, y: PAN_STEP },
  ArrowDown: { x: 0, y: -PAN_STEP },
};

type Model = typeof LightboxZoomModel.Type;

const withTransform = (
  model: Model,
  isEased: boolean,
  next: (geometry: ZoomGeometry) => ZoomTransform,
): Model => {
  if (model.geometry === null) return model;
  const transform = next(model.geometry);
  return {
    ...model,
    transform,
    isEased,
    isAnnounced:
      model.isAnnounced || isZoomed(transform) !== isZoomed(model.transform),
  };
};

const zoomedInAt = (model: Model, scale: number, point?: Point) =>
  withTransform(model, true, (geometry) => {
    const at = point ?? { x: geometry.width / 2, y: geometry.height / 2 };
    return moved(geometry, model.transform, at, at, scale);
  });

const fitted = (model: Model) => withTransform(model, true, () => FITTED);

/** Holds one item's zoom; `item` names it, and a new one starts fitted. */
export const LightboxZoom = Html.component({
  name: "AstryxLightboxZoom",
  props: Schema.Struct({ item: Schema.String, isEnabled: Schema.Boolean }),
  model: LightboxZoomModel,
  message: LightboxZoomMessage,
  restore: false,
}).make({
  init: () => FRESH,
  onPropsChange: (props, previous) =>
    props.item === previous.item
      ? undefined
      : LightboxZoomMessage.ChangedItem(),
  update: {
    ChangedItem: () => FRESH,
    MeasuredPhoto: ($, { geometry }) => ({
      ...$.model,
      geometry,
      isEased: false,
      transform:
        $.model.geometry === null
          ? FITTED
          : resized($.model.geometry, geometry, $.model.transform),
    }),
    MovedPhoto: ($, { from, to, factor }) =>
      withTransform($.model, false, (geometry) =>
        moved(
          geometry,
          $.model.transform,
          from,
          to,
          $.model.transform.scale * factor,
        ),
      ),
    DoublePressedPhoto: ($, { point, isTouch }) =>
      isZoomed($.model.transform)
        ? fitted($.model)
        : zoomedInAt(
            $.model,
            isTouch
              ? ($.model.geometry?.doubleTapScale ?? ZOOM_STEP)
              : ZOOM_STEP,
            point,
          ),
    PressedZoom: ($) =>
      isZoomed($.model.transform)
        ? fitted($.model)
        : zoomedInAt($.model, ZOOM_STEP),
    PressedZoomIn: ($) =>
      isZoomed($.model.transform) ? $.model : zoomedInAt($.model, ZOOM_STEP),
    PressedZoomOut: ($) => fitted($.model),
    PressedPan: ($, { x, y }) =>
      withTransform($.model, true, (geometry) =>
        resting(geometry, {
          x: $.model.transform.x + x,
          y: $.model.transform.y + y,
          scale: $.model.transform.scale,
        }),
      ),
  },
  parts: (p, model) => {
    const zoomed = isZoomed(model.transform);
    return {
      isZoomed: zoomed,
      isEased: model.isEased,
      isAnnounced: model.isAnnounced,
      transform: model.transform,
      keys: p.part("div", (b) =>
        b.on(
          "keydown",
          ({ key, ctrl, meta, alt }) => {
            if (!p.props.isEnabled || ctrl || meta || alt) return undefined;
            if (key === "+" || key === "=") {
              return LightboxZoomMessage.PressedZoomIn();
            }
            if (key === "-" || key === "0") {
              return LightboxZoomMessage.PressedZoomOut();
            }
            const pan = zoomed ? PANS[key] : undefined;
            return pan && LightboxZoomMessage.PressedPan(pan);
          },
          { preventDefault: true },
        ),
      ),
      stage: p.part("div", (b) =>
        b.attr(ZOOMED, zoomed ? "" : undefined).onMount(WatchPhoto()),
      ),
      button: p.part("button", (b) =>
        b
          .attr("type", "button")
          .attr("aria-pressed", zoomed ? "true" : "false")
          .attr("aria-disabled", p.props.isEnabled ? undefined : "true")
          .on("click", () =>
            p.props.isEnabled ? LightboxZoomMessage.PressedZoom() : undefined,
          ),
      ),
    };
  },
});
