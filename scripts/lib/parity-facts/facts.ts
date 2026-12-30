import type { Color } from "./color.ts";
import type { Point, Radii, Rect } from "./geometry.ts";

interface Placed {
  readonly rect: Rect;
  readonly clipped: Rect;
  readonly name: string;
  readonly order: number;
  readonly contrast: number;
}

export interface Border {
  readonly width: number;
  readonly color: Color;
  readonly style: string;
}

export interface Shadow {
  readonly offsets: readonly number[];
  readonly color: Color;
  readonly inset: boolean;
}

export interface Outline {
  readonly width: number;
  readonly offset: number;
  readonly style: string;
  readonly color: Color;
}

/** Stands for a color in `BoxGradient.written`. */
export const COLOR_MARK = "§";

export interface BoxGradient {
  readonly written: string;
  readonly colors: readonly Color[];
}

export interface Box extends Placed {
  readonly kind: "box";
  readonly radius: Radii;
  readonly fill: Color;
  readonly image: string;
  readonly gradients: readonly BoxGradient[];
  readonly border: Border | undefined;
  readonly shadow: readonly Shadow[];
  readonly outline: Outline | undefined;
}

export interface Line extends Placed {
  readonly kind: "line";
  readonly style: string;
  readonly fill: Color;
}

export interface Decoration {
  readonly line: string;
  readonly color: Color;
}

export interface Text extends Placed {
  readonly kind: "text";
  readonly text: string;
  readonly hangs: boolean;
  readonly fill: Color;
  readonly size: number;
  readonly weight: string;
  readonly italic: boolean;
  readonly decoration: Decoration | undefined;
  readonly cutBy: string;
}

export interface GradientStop {
  readonly color: Color;
  readonly opacity: number;
  readonly offset: number;
}

export interface Gradient {
  readonly element: string;
  readonly stops: readonly GradientStop[];
}

export interface Drawing extends Placed {
  readonly kind: "drawing";
  readonly parts: readonly (readonly Point[])[];
  readonly fill: Color | undefined;
  readonly fillGradient: Gradient | undefined;
  readonly stroke: Color | undefined;
  readonly strokeGradient: Gradient | undefined;
  readonly strokeWidth: number;
  readonly dashes: string;
}

export interface Picture extends Placed {
  readonly kind: "picture";
  readonly source: string;
}

export type Fact = Box | Line | Text | Drawing | Picture;

export interface Painted {
  readonly facts: readonly Fact[];
  readonly colorAt: (point: Point) => Color;
  readonly unread: readonly string[];
}
