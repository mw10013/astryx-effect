import {
  ChevronDown as ChevronDownSvg,
  Compass as CompassSvg,
  Ellipsis as EllipsisSvg,
  Folder as FolderSvg,
} from "lucide-static";

import { type Glyph, svg } from "#astryx-effect/glyph.ts";
import type {
  BuiltInIconName,
  IconColor,
  IconSize,
  IconProps as PortIconProps,
} from "#astryx-effect/Icon.ts";
import type { Case, Node } from "#parity/cases.ts";
import { hstack, text, W } from "#parity/shared/cases.ts";

const ChevronDown = svg(ChevronDownSvg);
const Compass = svg(CompassSvg);
const Ellipsis = svg(EllipsisSvg);
const Folder = svg(FolderSvg);

// A glyph, or a name Astryx's built-in icons resolve.
type IconProps = Omit<PortIconProps<Glyph | BuiltInIconName>, "xstyle">;

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Icon: {
      readonly props: IconProps;
      readonly children: readonly [];
    };
  }
}

const icon = (props: Partial<IconProps> = {}): Node => ({
  component: "Icon",
  props: { icon: ChevronDown, ...props },
  children: [],
});
const ICON_SIZES = [
  "xsm",
  "sm",
  "md",
  "lg",
] as const satisfies readonly IconSize[];
const ICON_COLORS = [
  "inherit",
  "primary",
  "secondary",
  "tertiary",
  "disabled",
  "accent",
  "info",
  "success",
  "error",
  "warning",
  "blue",
  "red",
  "green",
  "gray",
  "cyan",
  "teal",
  "yellow",
  "orange",
  "pink",
  "purple",
] as const satisfies readonly IconColor[];

export const cases: readonly Case[] = [
  ...ICON_SIZES.map((size) => ({
    id: `icon-size-${size}`,
    width: W,
    node: icon({ size }),
  })),
  ...ICON_COLORS.map((color) => ({
    id: `icon-color-${color}`,
    width: W,
    node: icon({ color, size: "lg" }),
  })),
  ...Object.entries({ Folder, Compass, Ellipsis }).map(([name, glyph]) => ({
    id: `icon-glyph-${name.toLowerCase()}`,
    width: W,
    node: icon({ icon: glyph, size: "lg", label: name }),
  })),
  // A name draws its built-in glyph in a 1em span.
  ...(["close", "chevronDown"] as const).flatMap((name) =>
    ICON_SIZES.map((size) => ({
      id: `icon-name-${name.toLowerCase()}-${size}`,
      width: W,
      node: icon({ icon: name, size, color: "accent" }),
    })),
  ),
  {
    id: "icon-name-label",
    width: W,
    node: icon({ icon: "close", size: "lg", label: "Close" }),
  },
  {
    // Beside a label, as the path draws its root folder.
    id: "icon-in-button",
    width: W,
    node: hstack(
      { gap: 2, vAlign: "center" },
      icon({ size: "sm" }),
      text("Folder", { type: "label" }),
    ),
  },
];
