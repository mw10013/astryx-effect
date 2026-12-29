import type { Case, Node } from "#parity/cases.ts";

interface Props {
  readonly isModal: true;
  readonly side: "start" | "end";
  readonly width?: number | undefined;
}

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly MobileNav: {
      readonly props: Props;
      readonly children: readonly [];
    };
  }
}

export const mobileNavBody = "Browse your workspace";
const navigation = (props: Omit<Props, "isModal">): Node => ({
  component: "MobileNav",
  props: { ...props, isModal: true },
  children: [],
});

export const cases: readonly Case[] = [
  {
    id: "mobile-nav-end",
    width: 390,
    viewport: 390,
    node: navigation({ side: "end" }),
  },
  {
    id: "mobile-nav-start",
    width: 390,
    viewport: 390,
    node: navigation({ side: "start", width: 240 }),
  },
];
