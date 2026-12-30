/** What a difference must pass to be one a person could see. No case changes them. */
export const LIMITS = {
  /** Position and size, shadow offsets, and how far an icon's outline strays, in px. */
  place: 0.75,
  /** A distance in OKLab, about one just-noticeable step. */
  color: 0.02,
  /** Each corner, in px. */
  radius: 1,
  /** Stroke width, outline width and outline offset, in px. */
  stroke: 0.5,
  /** In px. */
  fontSize: 0.25,
  /** Each length in a stroke's dash pattern, in px. */
  dash: 0.3,
  /** A pixel's slack on flat color, in levels of 255, in the picture check. */
  patchLevels: 8,
  /** Its extra slack, as a share of the color range of the 3×3 pixels around it. */
  patchRange: 0.35,
  /** The fewest differing pixels that make a patch. */
  patchPixels: 6,
  /** The thickness, in px, up to which a patch inside agreed text is smoothing. */
  sliver: 2,
} as const;
