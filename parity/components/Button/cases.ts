import type * as KitButton from "effect/ui/kit/Button";

import type {
  ButtonElevation,
  ButtonLookProps,
} from "#astryx-effect/Button.ts";
import type { Case, Node } from "#parity/cases.ts";
import {
  BUTTON_SIZES,
  BUTTON_VARIANTS,
  LONG,
  ringRoom,
  STAR,
  STATES,
  vstack,
  W,
} from "#parity/shared/cases.ts";

// A text icon and end content.
type ButtonProps = Omit<
  ButtonLookProps<never>,
  "xstyle" | "icon" | "endContent"
> & {
  readonly icon?: string | undefined;
  readonly endContent?: string | undefined;
  readonly props?: KitButton.ButtonProps | undefined;
};

// Link mode: `href` with the look props, no kit behavior.
type ButtonLinkProps = Omit<ButtonProps, "props" | "isLoading"> & {
  readonly href: string;
  readonly target?: string | undefined;
  readonly rel?: string | undefined;
};

/**
 * A button with Astryx's `tooltip` text, which the port draws with a
 * `Tooltip` around the button.
 */
interface ButtonTooltipProps {
  readonly tooltip: string;
  readonly button: ButtonProps;
}

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Button: {
      readonly props: ButtonProps;
      readonly children: readonly [];
    };
    readonly ButtonLink: {
      readonly props: ButtonLinkProps;
      readonly children: readonly [];
    };
    readonly ButtonTooltip: {
      readonly props: ButtonTooltipProps;
      readonly children: readonly [];
    };
  }
}

const button = (props: ButtonProps): Node => ({
  component: "Button",
  props,
  children: [],
});
const link = (props: Omit<ButtonLinkProps, "href">): Node => ({
  component: "ButtonLink",
  props: { href: "#next", ...props },
  children: [],
});
const BUTTON_ELEVATIONS = [
  "low",
  "med",
  "high",
] as const satisfies readonly ButtonElevation[];

export const cases: readonly Case[] = [
  ...BUTTON_VARIANTS.flatMap((variant) =>
    BUTTON_SIZES.flatMap((size) => [
      {
        id: `button-${variant}-${size}`,
        width: W,
        node: button({ label: "Save changes", variant, size }),
      },
      {
        id: `button-${variant}-${size}-icon`,
        width: W,
        node: button({ label: "Star", icon: STAR, variant, size }),
      },
    ]),
  ),
  ...BUTTON_VARIANTS.map((variant) => ({
    id: `button-${variant}-disabled`,
    width: W,
    node: button({
      label: "Save changes",
      variant,
      props: { disabled: true },
    }),
  })),
  // A spinner over the hidden label, in the variant's own colors.
  ...BUTTON_VARIANTS.map((variant) => ({
    id: `button-${variant}-loading`,
    width: W,
    node: button({ label: "Save changes", variant, isLoading: true }),
  })),
  {
    id: "button-loading-disabled",
    width: W,
    node: button({
      label: "Save changes",
      variant: "primary",
      isLoading: true,
      props: { disabled: true },
    }),
  },
  {
    id: "button-loading-lg-icon",
    width: W,
    node: button({ label: "Star", icon: STAR, size: "lg", isLoading: true }),
  },
  {
    id: "button-icon-only-prop",
    width: W,
    node: button({ label: "Star", icon: STAR, isIconOnly: true }),
  },
  ...BUTTON_SIZES.flatMap((size) =>
    (["secondary", "ghost"] as const).map((variant) => ({
      id: `button-icon-only-${variant}-${size}`,
      width: W,
      node: button({
        label: "Star",
        icon: STAR,
        isIconOnly: true,
        variant,
        size,
      }),
    })),
  ),
  {
    // Room above for the tooltip the focused button opens, centered over it.
    id: "button-tooltip",
    width: 400,
    node: vstack(
      { padding: 10, hAlign: "center" },
      {
        component: "ButtonTooltip",
        props: {
          tooltip: "Move to Trash",
          button: { label: "Trash", variant: "secondary" },
        },
        children: [],
      },
    ),
    state: { pseudo: "focus-visible", target: "Trash", opensPopover: true },
  },
  {
    id: "button-link-target-rel",
    width: W,
    node: link({
      label: "Docs",
      variant: "secondary",
      target: "_blank",
      rel: "noopener noreferrer",
    }),
  },
  {
    id: "button-end-content",
    width: W,
    node: button({ label: "Next", endContent: "→" }),
  },
  {
    id: "button-width",
    width: W,
    node: button({ label: "Wide", width: 240 }),
  },
  {
    // `maxWidth: 100%` and the label's ellipsis cut a long label.
    id: "button-narrow",
    width: 120,
    node: button({ label: LONG }),
  },
  // Padded, so the shadow falls inside the screenshot.
  ...BUTTON_ELEVATIONS.map((elevation) => ({
    id: `button-elevation-${elevation}`,
    width: W,
    node: vstack(
      { padding: 6, hAlign: "start" },
      button({ label: "Floating", elevation }),
    ),
  })),
  ...STATES.flatMap((pseudo) =>
    BUTTON_VARIANTS.map((variant) => ({
      id: `button-${variant}-${pseudo}`,
      width: W,
      node: ringRoom(button({ label: "Save changes", variant })),
      state: { pseudo, target: "Save changes" },
    })),
  ),
  // An `<a>` with the button's look: no underline, the variant's colors.
  ...BUTTON_VARIANTS.map((variant) => ({
    id: `button-link-${variant}`,
    width: W,
    node: link({ label: "Get started", variant, endContent: "→" }),
  })),
  {
    id: "button-link-lg-icon",
    width: W,
    node: link({ label: "Star", icon: STAR, size: "lg" }),
  },
  ...STATES.map((pseudo) => ({
    id: `button-link-primary-${pseudo}`,
    width: W,
    node: ringRoom(link({ label: "Get started", variant: "primary" })),
    state: { pseudo, target: "Get started" },
  })),
];
