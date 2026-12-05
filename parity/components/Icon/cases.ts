import { ChevronDown, Compass, Ellipsis, Folder } from "lucide";

import type {
  IconColor,
  IconSize,
  IconProps as PortIconProps,
} from "#astryx-effect/Icon.ts";
import type { Case, Node } from "#parity/cases.ts";
import { hstack, text, W } from "#parity/shared/cases.ts";

type IconProps = Omit<PortIconProps, "xstyle">;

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
  "disabled",
  "accent",
  "error",
  "success",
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
