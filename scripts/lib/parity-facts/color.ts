/**
 * The colors Chromium's computed styles come in, read into sRGB, and compared
 * the way a person sees them.
 */

/** sRGB, each part 0 to 1. */
export type Color = readonly [
  red: number,
  green: number,
  blue: number,
  alpha: number,
];

export const TRANSPARENT: Color = [0, 0, 0, 0];

/** A color function or keyword inside a longer value, such as a shadow. */
export const COLOR_PATTERN =
  /(?:rgba?|oklab|oklch|color)\([^()]*\)|transparent/gu;

const clamp = (value: number) => Math.min(1, Math.max(0, value));

const toLinear = (channel: number) =>
  channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;

const toGamma = (channel: number) =>
  channel <= 0.0031308 ? channel * 12.92 : 1.055 * channel ** (1 / 2.4) - 0.055;

const toOklab = ([red, green, blue]: Color) => {
  const r = toLinear(red);
  const g = toLinear(green);
  const b = toLinear(blue);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ] as const;
};

const fromOklab = (
  lightness: number,
  a: number,
  b: number,
  alpha: number,
): Color => {
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const channel = (value: number) => toGamma(clamp(value));
  return [
    channel(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    channel(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    channel(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
    alpha,
  ];
};

const numbersIn = (value: string) =>
  (value.match(/-?[\d.]+(?:e-?\d+)?%?|none/gu) ?? []).map((part) => {
    if (part === "none") return 0;
    return part.endsWith("%") ? Number(part.slice(0, -1)) / 100 : Number(part);
  });

/** `undefined` for a syntax it doesn't know. */
export const parseColor = (css: string): Color | undefined => {
  if (css === "transparent" || css === "none" || css === "") return TRANSPARENT;
  const parts = numbersIn(css.replace(/^color\(srgb /u, ""));
  const [first = 0, second = 0, third = 0, alpha = 1] = parts;
  if (css.startsWith("rgb")) {
    return [first / 255, second / 255, third / 255, alpha];
  }
  if (css.startsWith("color(srgb ")) return [first, second, third, alpha];
  if (css.startsWith("oklab")) return fromOklab(first, second, third, alpha);
  if (css.startsWith("oklch")) {
    const hue = (third * Math.PI) / 180;
    return fromOklab(
      first,
      second * Math.cos(hue),
      second * Math.sin(hue),
      alpha,
    );
  }
  return undefined;
};

/** Distance in OKLab, not counting alpha. */
export const distance = (a: Color, b: Color) => {
  const [l, m, s] = toOklab(a);
  const [otherL, otherM, otherS] = toOklab(b);
  return Math.hypot(l - otherL, m - otherM, s - otherS);
};

/** The opaque color of `top` drawn over `under`. */
export const over = (top: Color, under: Color): Color => {
  const alpha = top[3];
  const mix = (above: number, below: number) =>
    above * alpha + below * (1 - alpha);
  return [
    mix(top[0], under[0]),
    mix(top[1], under[1]),
    mix(top[2], under[2]),
    1,
  ];
};

export const toHex = ([red, green, blue]: Color) =>
  `#${[red, green, blue]
    .map((channel) =>
      Math.round(clamp(channel) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
