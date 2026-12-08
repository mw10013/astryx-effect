import type {
  SpinnerProps as PortSpinnerProps,
  SpinnerShade,
  SpinnerSize,
} from "#astryx-effect/Spinner.ts";
import type { Case, Node } from "#parity/cases.ts";
import { W } from "#parity/shared/cases.ts";

type SpinnerProps = Omit<PortSpinnerProps, "xstyle">;

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Spinner: {
      readonly props: SpinnerProps;
      readonly children: readonly [];
    };
  }
}

const spinner = (props: SpinnerProps = {}): Node => ({
  component: "Spinner",
  props,
  children: [],
});
const SPINNER_SIZES = [
  "sm",
  "md",
  "lg",
  "xl",
] as const satisfies readonly SpinnerSize[];
const SPINNER_SHADES = [
  "default",
  "subtle",
  "onMedia",
  "inherit",
] as const satisfies readonly SpinnerShade[];

// The ring is drawn at rest: the screenshot stops its turn.
export const cases: readonly Case[] = [
  ...SPINNER_SIZES.map((size) => ({
    id: `spinner-size-${size}`,
    width: W,
    node: spinner({ size }),
  })),
  ...SPINNER_SHADES.map((shade) => ({
    id: `spinner-shade-${shade}`,
    width: W,
    node: spinner({ size: "xl", shade }),
  })),
  {
    id: "spinner-label",
    width: W,
    node: spinner({ size: "lg", label: "Loading images" }),
  },
  {
    id: "spinner-aria-label",
    width: W,
    node: spinner({ "aria-label": "Loading data" }),
  },
];
