// Copyright (c) Meta Platforms, Inc. and affiliates.

import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Html from "effect/ui/html/Html";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";

const Mode = Schema.NullOr(Schema.Literals(["dark", "light"]));
const Region = Schema.Struct({
  x: Schema.Number,
  y: Schema.Number,
  width: Schema.Number,
  height: Schema.Number,
});
const Source = Schema.Struct({
  src: Schema.optional(Schema.NullOr(Schema.String)),
  region: Schema.optional(Region),
  threshold: Schema.optional(Schema.Number),
});

// Astryx's hooks/useImageMode.ts averages a 10 by 10 sample before computing APCA lightness.
const sample = (
  image: HTMLImageElement,
  { region, threshold = 0.5 }: typeof Source.Type,
): typeof Mode.Type => {
  const { naturalWidth: w, naturalHeight: h } = image;
  const { x, y, width, height } = region ?? { x: 0, y: 0, width: 1, height: 1 };
  const size = 10;
  const canvas = image.ownerDocument.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.drawImage(
    image,
    Math.round(x * w),
    Math.round(y * h),
    Math.round(width * w),
    Math.round(height * h),
    0,
    0,
    size,
    size,
  );
  const { data } = context.getImageData(0, 0, size, size);
  let blue = 0,
    green = 0,
    red = 0;
  for (let i = 0; i < data.length; i += 4) {
    red += data[i];
    green += data[i + 1];
    blue += data[i + 2];
  }
  const linear = (total: number) => (total / (size * size * 255)) ** 2.4;
  const lightness =
    (0.2126729 * linear(red) +
      0.7151522 * linear(green) +
      0.072175 * linear(blue)) **
    0.56;
  return lightness > threshold ? "light" : "dark";
};

const MeasureImage = Mount.makeStream(
  "AstryxImageMode.Measure",
  { args: Source },
  (image: HTMLImageElement, _, changes) =>
    Stream.switchMap(changes, (source) => {
      if (!source.src) return Stream.succeed(null);
      const read = () =>
        image.complete && image.naturalWidth > 0
          ? Effect.try(() => sample(image, source)).pipe(
              Effect.orElseSucceed(() => null),
            )
          : Effect.succeed(null);
      return Stream.concat(
        Stream.succeed(undefined),
        Stream.merge(
          Stream.fromEventListener(image, "load"),
          Stream.fromEventListener(image, "error"),
        ),
      ).pipe(Stream.mapEffect(read), Stream.changes);
    }),
);

const Message = UiSchema.TaggedEnum({ Measured: { mode: Mode } });

/**
 * Draw the photo with `image(h.img)` and pass `mode: mode ?? "dark"` to
 * MediaTheme. The region uses fractions of the source image.
 * The fallback defaults to null during
 * loading and when the browser cannot read the pixels. For cross-origin
 * images set crossorigin="anonymous" and enable CORS on the image server.
 */
export const ImageMode = Html.component({
  name: "AstryxImageMode",
  props: Schema.Struct({ ...Source.fields, fallback: Schema.optional(Mode) }),
  model: Mode,
  message: Message,
  restore: false,
}).make({
  init: () => null,
  onPropsChange: (props, previous) =>
    props.src === previous.src ? undefined : Message.Measured({ mode: null }),
  update: ($, { mode }) => $.set(mode),
  parts: (p, mode) => {
    const { fallback, ...source } = p.props;
    return {
      mode: mode ?? fallback ?? null,
      image: p.part("img", (b) =>
        b
          .attr(
            "src",
            source.src === "" ? undefined : (source.src ?? undefined),
          )
          .onMount(
            MeasureImage(source).pipe(
              Mount.map((mode) => Message.Measured({ mode })),
            ),
          ),
      ),
    };
  },
});
