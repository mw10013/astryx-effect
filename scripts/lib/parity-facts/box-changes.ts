import { type Color, distance, TRANSPARENT } from "./color.ts";
import {
  both,
  colorDelta,
  type Delta,
  delta,
  hex,
  looksAlike,
  type Rim,
  type Sides,
  tenth,
} from "./delta.ts";
import { type Box, COLOR_MARK } from "./facts.ts";
import { heightOf, widthOf } from "./geometry.ts";
import { LIMITS } from "./limits.ts";

const isPill = ({ radius, rect }: Box) =>
  radius.every(
    (corner) => corner >= Math.min(widthOf(rect), heightOf(rect)) / 2 - 0.1,
  );

const borderOf = ({ border }: Box) =>
  border === undefined
    ? "none"
    : `${tenth(border.width)}px ${hex(border.color)}`;

const outlineOf = ({ outline }: Box) => {
  if (outline === undefined) return "none";
  const style = outline.style === "solid" ? "" : `${outline.style} `;
  return `${tenth(outline.width)}px ${style}${hex(outline.color)} ${tenth(outline.offset)}px out`;
};

const shadowOf = ({ shadow }: Box) =>
  shadow
    .map(
      (one) =>
        `${one.inset ? "inset " : ""}${one.offsets.join(" ")} ${hex(one.color)}`,
    )
    .join(", ") || "none";

const rimsOf = (a: Box, b: Box): readonly Rim[] =>
  [a, b].map((box) => ({ rect: box.clipped, corner: Math.max(...box.radius) }));

/** `delta`, which `explain` may drop when one side draws none of it. */
const edgeDelta = (
  change: "border" | "outline" | "shadow",
  [a, b]: readonly [Box, Box],
  [mine, theirs]: readonly [string, string],
): Delta => ({
  ...delta(change, both(mine, theirs)),
  ...((mine === "none" || theirs === "none") && { rims: rimsOf(a, b) }),
});

/** A box's fill as written: its gradients, or the flat color. */
const fillOf = ({ fill, gradients }: Box) =>
  gradients.length === 0
    ? hex(fill)
    : gradients
        .map(({ written, colors }) =>
          written
            .split(COLOR_MARK)
            .map((text, index) => {
              const color = colors[index - 1];
              return color === undefined
                ? text
                : `${hex(color)} ${String(Number(color[3].toFixed(2)))}${text}`;
            })
            .join(""),
        )
        .join(", ");

const isSameStop = (a: Color, b: Color) =>
  Math.abs(a[3] - b[3]) <= 0.01 &&
  ((a[3] < 0.004 && b[3] < 0.004) || distance(a, b) <= LIMITS.color);

const isSameGradients = (a: Box, b: Box) =>
  a.gradients.length === b.gradients.length &&
  a.gradients.every(({ written, colors }, index) => {
    const other = b.gradients[index];
    return (
      other?.written === written &&
      other.colors.length === colors.length &&
      colors.every((color, stop) =>
        isSameStop(color, other.colors[stop] ?? TRANSPARENT),
      )
    );
  });

const fillDeltas = (a: Box, b: Box): readonly Delta[] => {
  const hasImage = a.image !== "" || b.image !== "";
  if (hasImage && [a, b].some((box) => box.image.includes("url("))) return [];
  if (hasImage && !isSameGradients(a, b)) {
    return [delta("fill", both(fillOf(a), fillOf(b)))];
  }
  return colorDelta("fill", a.fill, b.fill);
};

const borderDeltas = (sides: Sides, a: Box, b: Box): readonly Delta[] => {
  if (a.border === undefined && b.border === undefined) return [];
  if (a.border?.width !== b.border?.width) {
    const isOneSided = a.border === undefined || b.border === undefined;
    return isOneSided &&
      (a.border ?? b.border)?.style === "solid" &&
      looksAlike(sides.astryx, sides.port, a.clipped)
      ? []
      : [edgeDelta("border", [a, b], [borderOf(a), borderOf(b)])];
  }
  if (a.border === undefined || b.border === undefined) return [];
  return [
    ...colorDelta("border color", a.border.color, b.border.color),
    ...(a.border.style === b.border.style
      ? []
      : [delta("border style", both(a.border.style, b.border.style))]),
  ];
};

export const boxDeltas = (sides: Sides, a: Box, b: Box): readonly Delta[] => {
  const deltas: Delta[] = [...fillDeltas(a, b)];
  const corner = a.radius.findIndex(
    (radius, index) =>
      Math.abs(radius - (b.radius[index] ?? 0)) > LIMITS.radius,
  );
  if (corner !== -1 && !(isPill(a) && isPill(b))) {
    deltas.push(
      delta(
        "corner radius",
        both(
          `${tenth(a.radius[corner] ?? 0)}px`,
          `${tenth(b.radius[corner] ?? 0)}px`,
        ),
      ),
    );
  }
  deltas.push(...borderDeltas(sides, a, b));
  const isApart =
    (a.outline === undefined) !== (b.outline === undefined) ||
    (a.outline !== undefined &&
      b.outline !== undefined &&
      (Math.abs(a.outline.width - b.outline.width) > LIMITS.stroke ||
        a.outline.style !== b.outline.style ||
        Math.abs(a.outline.offset - b.outline.offset) > LIMITS.stroke));
  deltas.push(
    ...(isApart
      ? [edgeDelta("outline", [a, b], [outlineOf(a), outlineOf(b)])]
      : colorDelta("outline color", a.outline?.color, b.outline?.color)),
  );
  const isShadowApart =
    a.shadow.length !== b.shadow.length ||
    a.shadow.some((one, index) => {
      const other = b.shadow[index];
      return (
        other === undefined ||
        one.inset !== other.inset ||
        distance(one.color, other.color) > LIMITS.color ||
        one.offsets.some(
          (offset, side) =>
            Math.abs(offset - (other.offsets[side] ?? 0)) > LIMITS.place,
        )
      );
    });
  if (isShadowApart) {
    deltas.push(edgeDelta("shadow", [a, b], [shadowOf(a), shadowOf(b)]));
  }
  return deltas;
};
