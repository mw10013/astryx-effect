/**
 * What a page paints, one fact for each thing a person could point at. Class
 * names, roles and DOM structure are not facts.
 */
import type { Color } from "./color.ts";
import type { Point, Radii, Rect } from "./geometry.ts";

interface Placed {
  /** The box as laid out. */
  readonly rect: Rect;
  /** What shows of `rect` inside its clips. */
  readonly clipped: Rect;
  /** An `astryx-*` class and tag, or the tag alone, to name it in a message. */
  readonly name: string;
  /** Later paints over earlier. */
  readonly order: number;
  /** How far, in OKLab, it stands out from what it is drawn on. */
  readonly contrast: number;
}

export interface Border {
  readonly width: number;
  readonly color: Color;
  readonly style: string;
}

export interface Shadow {
  /** `x`, `y`, blur and spread, in px. */
  readonly offsets: readonly number[];
  readonly color: Color;
  readonly inset: boolean;
}

export interface Outline {
  readonly width: number;
  readonly offset: number;
  readonly color: Color;
}

/** A filled, bordered, shadowed or outlined rectangle. */
export interface Box extends Placed {
  readonly kind: "box";
  readonly radius: Radii;
  readonly fill: Color;
  /** `gradient` or a `url(…)`, which the fill doesn't say; else empty. */
  readonly image: string;
  readonly border: Border | undefined;
  readonly shadow: readonly Shadow[];
  readonly outline: Outline | undefined;
}

/** A rule at most 2px thick, or one side of a box's border. */
export interface Line extends Placed {
  readonly kind: "line";
  readonly fill: Color;
}

export interface Decoration {
  /** Line and style, such as `underline solid`. */
  readonly line: string;
  readonly color: Color;
}

/** A run of words on one line, or a text area's wrapped value. */
export interface Text extends Placed {
  readonly kind: "text";
  readonly text: string;
  /** It ends in a space, so its width says nothing. */
  readonly hangs: boolean;
  readonly fill: Color;
  readonly size: number;
  readonly weight: string;
  readonly italic: boolean;
  readonly decoration: Decoration | undefined;
  /** `text-overflow` where an ancestor cuts it sideways; else empty. */
  readonly cutBy: string;
}

export interface GradientStop {
  readonly color: Color;
  /** `stop-opacity` times the color's own alpha. */
  readonly opacity: number;
  /** 0 to 1 along the gradient. */
  readonly offset: number;
}

/** An SVG paint server a drawing's fill or stroke points to. */
export interface Gradient {
  /** `linearGradient`, `pattern`, or `missing` when the id isn't there. */
  readonly element: string;
  readonly stops: readonly GradientStop[];
}

/** SVG outlines, on screen. */
export interface Drawing extends Placed {
  readonly kind: "drawing";
  readonly parts: readonly (readonly Point[])[];
  readonly fill: Color | undefined;
  /** `fill` is `undefined` when a gradient paints it. */
  readonly fillGradient: Gradient | undefined;
  readonly stroke: Color | undefined;
  readonly strokeGradient: Gradient | undefined;
  readonly strokeWidth: number;
  readonly dashes: string;
}

/** An image, canvas, video or frame: only its pictures say what it shows. */
export interface Picture extends Placed {
  readonly kind: "picture";
  readonly source: string;
}

export type Fact = Box | Line | Text | Drawing | Picture;

export interface Painted {
  readonly facts: readonly Fact[];
  /** The color the boxes make at a point. */
  readonly colorAt: (point: Point) => Color;
  /** Color syntaxes the reader doesn't know. */
  readonly unread: readonly string[];
}
