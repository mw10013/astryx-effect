/** What differs between two boxes: fill, corners, border, outline and shadow. */
import { distance } from "./color.ts";
import {
  both,
  colorDelta,
  type Delta,
  delta,
  hex,
  looksAlike,
  type Sides,
  tenth,
} from "./delta.ts";
import type { Box } from "./facts.ts";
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

const outlineOf = ({ outline }: Box) =>
  outline === undefined
    ? "none"
    : `${tenth(outline.width)}px ${hex(outline.color)} ${tenth(outline.offset)}px out`;

const shadowOf = ({ shadow }: Box) =>
  shadow
    .map(
      (one) =>
        `${one.inset ? "inset " : ""}${one.offsets.join(" ")} ${hex(one.color)}`,
    )
    .join(", ") || "none";

const borderDeltas = (sides: Sides, a: Box, b: Box): readonly Delta[] => {
  if (a.border === undefined && b.border === undefined) return [];
  if (a.border?.width !== b.border?.width) {
    const isOneSided = a.border === undefined || b.border === undefined;
    return isOneSided && looksAlike(sides.astryx, sides.port, a.clipped)
      ? []
      : [delta("border", both(borderOf(a), borderOf(b)))];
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
  const deltas: Delta[] = [];
  if (a.image === "" && b.image === "") {
    deltas.push(...colorDelta("fill", a.fill, b.fill));
  }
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
        Math.abs(a.outline.offset - b.outline.offset) > LIMITS.stroke));
  deltas.push(
    ...(isApart
      ? [delta("outline", both(outlineOf(a), outlineOf(b)))]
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
    deltas.push(delta("shadow", both(shadowOf(a), shadowOf(b))));
  }
  return deltas;
};
