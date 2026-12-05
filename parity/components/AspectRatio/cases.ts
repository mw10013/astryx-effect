import type {
  AspectRatioFit,
  AspectRatioShape,
  AspectRatioProps as PortAspectRatioProps,
} from "#astryx-effect/AspectRatio.ts";
import type { Case, Child, Node } from "#parity/cases.ts";
import { text, W } from "#parity/shared/cases.ts";

// Without `xstyle`, which each host compiles on its own.
type AspectRatioProps = Omit<PortAspectRatioProps, "xstyle">;

/** An `img`, so `fit`'s `object-fit` has a replaced element to act on. */
interface AspectRatioImageProps {
  readonly src: string;
  readonly alt: string;
}

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly AspectRatio: {
      readonly props: AspectRatioProps;
      readonly children: readonly Child[];
    };
    readonly AspectRatioImage: {
      readonly props: AspectRatioImageProps;
      readonly children: readonly [];
    };
  }
}

const aspectRatio = (props: AspectRatioProps, ...children: Child[]): Node => ({
  component: "AspectRatio",
  props,
  children,
});

// A 2:1 picture, wider than every box below, so cover crops its sides and
// contain letterboxes it.
const PICTURE = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100"><rect width="200" height="100" fill="#3b82f6"/><circle cx="100" cy="50" r="40" fill="#f59e0b"/><rect width="20" height="100" fill="#10b981"/></svg>',
)}`;

const image = (): Node => ({
  component: "AspectRatioImage",
  props: { src: PICTURE, alt: "A circle on a band" },
  children: [],
});

const FITS = [
  "cover",
  "contain",
  "center",
] as const satisfies readonly AspectRatioFit[];

const SHAPES = [
  "rectangle",
  "ellipse",
] as const satisfies readonly AspectRatioShape[];

export const cases: readonly Case[] = [
  ...[
    { name: "16-9", ratio: 16 / 9 },
    { name: "4-3", ratio: 4 / 3 },
    { name: "1-1", ratio: 1 },
  ].map(({ name, ratio }) => ({
    id: `aspect-ratio-ratio-${name}`,
    width: W,
    node: aspectRatio({ ratio }, image()),
  })),
  ...FITS.map((fit) => ({
    id: `aspect-ratio-fit-${fit}`,
    width: W,
    node: aspectRatio({ ratio: 1, fit }, image()),
  })),
  {
    id: "aspect-ratio-fit-center-text",
    width: W,
    node: aspectRatio({ ratio: 2, fit: "center" }, text("Centered")),
  },
  ...SHAPES.map((shape) => ({
    id: `aspect-ratio-shape-${shape}`,
    width: W,
    node: aspectRatio({ ratio: 4 / 3, shape, fit: "cover" }, image()),
  })),
];
