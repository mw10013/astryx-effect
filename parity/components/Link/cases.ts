import {
  colorStyles,
  sizeByTypeStyles,
} from "@astryxdesign/core/Text/text.stylex";

import type { LinkProps as PortLinkProps } from "#astryx-effect/Link.ts";
import type { Case, Child, Node } from "#parity/cases.ts";
import { LONG, ringRoom, STATES, W } from "#parity/shared/cases.ts";

// Without `xstyle`, which each host compiles on its own.
type LinkProps = Omit<PortLinkProps, "xstyle">;

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Link: {
      readonly props: LinkProps;
      readonly children: readonly Child[];
    };
  }
}

const keys = <K extends string>(record: Readonly<Record<K, unknown>>) =>
  Object.keys(record) as K[];

const link = (props: LinkProps, label = "Read the docs"): Node => ({
  component: "Link",
  props: { href: "#docs", ...props },
  children: [label],
});

// From Astryx's own style modules, so a value Astryx adds gets a case.
const COLORS = keys(colorStyles);
const TYPES = keys(sizeByTypeStyles);

export const cases: readonly Case[] = [
  ...COLORS.map((color) => ({
    id: `link-color-${color}`,
    width: W,
    node: link({ color }),
  })),
  ...TYPES.map((type) => ({
    id: `link-type-${type}`,
    width: W,
    node: link({ type }),
  })),
  {
    id: "link-size-weight",
    width: W,
    node: link({ size: "sm", weight: "semibold" }),
  },
  {
    id: "link-underline",
    width: W,
    node: link({ hasUnderline: true }),
  },
  {
    id: "link-standalone",
    width: W,
    node: link({ isStandalone: true, type: "inherit" }),
  },
  {
    id: "link-disabled",
    width: W,
    node: link({ isDisabled: true }),
  },
  {
    id: "link-external",
    width: W,
    node: link({ isExternalLink: true }, "Astryx on GitHub"),
  },
  {
    id: "link-supporting-secondary",
    width: W,
    node: link(
      { type: "supporting", size: "sm", color: "secondary" },
      "Forgot password?",
    ),
  },
  {
    id: "link-maxlines-1",
    width: 200,
    node: link({ maxLines: 1 }, LONG),
  },
  {
    id: "link-maxlines-2",
    width: 200,
    node: link({ maxLines: 2 }, LONG),
  },
  {
    id: "link-display-block",
    width: W,
    node: link({ display: "block" }),
  },
  {
    // An `<a>` without `href`, which no `:link` style reaches.
    id: "link-no-href",
    width: W,
    node: link({ href: undefined }),
  },
  {
    // Focus finds it by `label`, its accessible name over the text.
    id: "link-label-focus-visible",
    width: W,
    node: ringRoom(link({ label: "Documentation home" })),
    state: { pseudo: "focus-visible", target: "Documentation home" },
  },
  {
    id: "link-target-rel",
    width: W,
    node: link({ target: "_blank", rel: "noopener" }),
  },
  {
    id: "link-download",
    width: W,
    node: link({ download: "docs.pdf" }, "Download the docs"),
  },
  {
    // The new-tab text is visually hidden; the name carries it.
    id: "link-new-tab-label",
    width: W,
    node: ringRoom(
      link(
        { isExternalLink: true, newTabLabel: "in a new window" },
        "Astryx on GitHub",
      ),
    ),
    state: {
      pseudo: "focus-visible",
      target: "Astryx on GitHub in a new window",
    },
  },
  {
    id: "link-in-text",
    width: W,
    node: {
      component: "Text",
      props: { as: "p" },
      children: [
        "Before you start, ",
        link({}, "read the docs"),
        " and come back.",
      ],
    },
  },
  ...STATES.flatMap((pseudo) => [
    {
      id: `link-${pseudo}`,
      width: W,
      node: ringRoom(link({})),
      state: { pseudo, target: "Read the docs" },
    },
    {
      id: `link-secondary-${pseudo}`,
      width: W,
      node: ringRoom(link({ color: "secondary" })),
      state: { pseudo, target: "Read the docs" },
    },
  ]),
  {
    id: "link-disabled-focus-visible",
    width: W,
    node: ringRoom(link({ isDisabled: true })),
    state: { pseudo: "focus-visible", target: "Read the docs" },
  },
];
