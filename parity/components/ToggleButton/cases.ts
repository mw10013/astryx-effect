import type * as Toggle from "effect/ui/kit/Toggle";

import type { ButtonElevation } from "#astryx-effect/Button.ts";
import type { ToggleButtonLookProps } from "#astryx-effect/ToggleButton.ts";
import type { Case, Node } from "#parity/cases.ts";
import {
  BUTTON_SIZES,
  ringRoom,
  STAR,
  STATES,
  W,
} from "#parity/shared/cases.ts";

// Text icons, and the kit's props without `onToggle`.
type ToggleButtonProps = Omit<
  ToggleButtonLookProps<never>,
  "xstyle" | "icon" | "pressedIcon"
> & {
  readonly icon?: string | undefined;
  readonly pressedIcon?: string | undefined;
  readonly props: Toggle.ToggleProps;
};

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly ToggleButton: {
      readonly props: ToggleButtonProps;
      readonly children: readonly [];
    };
  }
}

const toggleButton = (
  look: Partial<ToggleButtonProps> = {},
  props: Partial<Toggle.ToggleProps> = {},
): Node => ({
  component: "ToggleButton",
  props: {
    label: "Bold",
    ...look,
    props: { pressed: false, ...props },
  },
  children: [],
});
const PRESSED = [false, true] as const;
const pressedName = (pressed: boolean) => (pressed ? "pressed" : "unpressed");
const ELEVATIONS = [
  "low",
  "med",
  "high",
] as const satisfies readonly ButtonElevation[];

export const cases: readonly Case[] = [
  {
    id: "togglebutton-custom-content",
    width: W,
    node: toggleButton({ children: "B" }),
  },
  ...BUTTON_SIZES.flatMap((size) =>
    PRESSED.map((pressed) => ({
      id: `toggle-button-${size}-${pressedName(pressed)}`,
      width: W,
      node: toggleButton({ size }, { pressed }),
    })),
  ),
  ...PRESSED.flatMap((pressed) => [
    {
      id: `toggle-button-icon-${pressedName(pressed)}`,
      width: W,
      node: toggleButton({ label: "Favorite", icon: STAR }, { pressed }),
    },
    {
      id: `toggle-button-icon-only-${pressedName(pressed)}`,
      width: W,
      node: toggleButton(
        { label: "Favorite", icon: STAR, isIconOnly: true },
        { pressed },
      ),
    },
    {
      id: `toggle-button-pressed-icon-${pressedName(pressed)}`,
      width: W,
      node: toggleButton(
        { label: "Favorite", icon: "☆", pressedIcon: STAR },
        { pressed },
      ),
    },
    {
      id: `toggle-button-disabled-${pressedName(pressed)}`,
      width: W,
      node: toggleButton({}, { pressed, disabled: true }),
    },
  ]),
  ...ELEVATIONS.map((elevation) => ({
    id: `toggle-button-elevation-${elevation}`,
    width: W,
    node: ringRoom(toggleButton({ elevation }, { pressed: true })),
  })),
  {
    id: "toggle-button-loading",
    width: W,
    node: toggleButton({ isLoading: true }, { pressed: true }),
  },
  ...PRESSED.flatMap((pressed) =>
    STATES.map((pseudo) => ({
      id: `toggle-button-${pressedName(pressed)}-${pseudo}`,
      width: W,
      node: ringRoom(toggleButton({}, { pressed })),
      state: { pseudo, target: "Bold" },
    })),
  ),
];
