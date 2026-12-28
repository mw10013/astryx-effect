import type { ButtonSize, ButtonVariant } from "#astryx-effect/Button.ts";
import type { ButtonGroupLookProps } from "#astryx-effect/ButtonGroup.ts";
import type { Case, Node } from "#parity/cases.ts";
import {
  BUTTON_SIZES,
  BUTTON_VARIANTS,
  ringRoom,
  STAR,
  STATES,
  W,
} from "#parity/shared/cases.ts";

interface Member {
  readonly label: string;
  readonly variant?: ButtonVariant | undefined;
  readonly size?: ButtonSize | undefined;
  readonly isDisabled?: boolean | undefined;
  /** Drawn as an `IconButton`. */
  readonly icon?: string | undefined;
}

type ButtonGroupProps = Omit<ButtonGroupLookProps, "label" | "xstyle"> & {
  readonly orientation?: "horizontal" | "vertical" | undefined;
  readonly isDisabled?: boolean | undefined;
  readonly members: readonly Member[];
};

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly ButtonGroup: {
      readonly props: ButtonGroupProps;
      readonly children: readonly [];
    };
  }
}

const group = (props: ButtonGroupProps): Node =>
  ringRoom({ component: "ButtonGroup", props, children: [] });

const three = (variant?: ButtonVariant): readonly Member[] => [
  { label: "Copy", variant },
  { label: "Cut", variant },
  { label: "Paste", variant },
];

const ORIENTATIONS = ["horizontal", "vertical"] as const;

export const cases: readonly Case[] = [
  ...ORIENTATIONS.flatMap((orientation) =>
    BUTTON_VARIANTS.map((variant) => ({
      id: `button-group-${orientation}-${variant}`,
      width: W,
      node: group({ orientation, members: three(variant) }),
    })),
  ),
  ...BUTTON_SIZES.map((size) => ({
    id: `button-group-size-${size}`,
    width: W,
    node: group({
      size,
      members: [
        { label: "Save", variant: "primary" },
        { label: "Save options", variant: "primary", icon: STAR },
      ],
    }),
  })),
  ...(["low", "med", "high"] as const).map((elevation) => ({
    id: `button-group-elevation-${elevation}`,
    width: W,
    node: group({ elevation, members: three() }),
  })),
  {
    id: "button-group-one",
    width: W,
    node: group({ members: [{ label: "Alone" }] }),
  },
  {
    id: "button-group-disabled",
    width: W,
    node: group({ isDisabled: true, members: three() }),
  },
  {
    id: "button-group-member-disabled",
    width: W,
    node: group({
      members: [{ label: "Copy" }, { label: "Cut", isDisabled: true }],
    }),
  },
  ...STATES.map((pseudo) => ({
    id: `button-group-${pseudo}`,
    width: W,
    node: group({ members: three() }),
    state: { pseudo, target: "Copy" },
  })),
];
