import type * as KitButton from "effect/ui/kit/Button";

import type { IconButtonLookProps } from "#astryx-effect/IconButton.ts";
import type { Case, Node } from "#parity/cases.ts";
import {
  BUTTON_SIZES,
  BUTTON_VARIANTS,
  STAR,
  W,
} from "#parity/shared/cases.ts";

// A text icon.
type IconButtonProps = Omit<IconButtonLookProps<never>, "xstyle" | "icon"> & {
  readonly icon: string;
  readonly props?: KitButton.ButtonProps | undefined;
};

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly IconButton: {
      readonly props: IconButtonProps;
      readonly children: readonly [];
    };
  }
}

const iconButton = (props: IconButtonProps): Node => ({
  component: "IconButton",
  props,
  children: [],
});

export const cases: readonly Case[] = [
  ...BUTTON_VARIANTS.flatMap((variant) =>
    BUTTON_SIZES.map((size) => ({
      id: `icon-button-${variant}-${size}`,
      width: W,
      node: iconButton({ label: "Star", icon: STAR, variant, size }),
    })),
  ),
  // The spinner scales with the button.
  ...(["sm", "lg"] as const).map((size) => ({
    id: `icon-button-loading-${size}`,
    width: W,
    node: iconButton({ label: "Star", icon: STAR, size, isLoading: true }),
  })),
  {
    id: "icon-button-width",
    width: W,
    node: iconButton({ label: "Star", icon: STAR, width: 96 }),
  },
];
