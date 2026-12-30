import type { DrawerProps as PortDrawerProps } from "#astryx-effect/Drawer.ts";
import type { Case, ExpectedDiff, Node } from "#parity/cases.ts";

/**
 * An open drawer, in the top layer, which the script screenshots across the
 * viewport. Its content is Astryx's `Layout`: a `DrawerHeader` and the body in
 * a `LayoutContent`.
 */
export interface DrawerProps {
  /** Always `true`: a drawer draws in the top layer, alone on its page. */
  readonly isModal: true;
  readonly drawer: Pick<
    PortDrawerProps<never>,
    "side" | "width" | "padding" | "experimental"
  >;
  /** `false` draws no scrim: the kit's `modal: false`. */
  readonly hasScrim?: boolean | undefined;
  /** `hasClose` draws the close button, Astryx's `onOpenChange`. */
  readonly header?:
    | {
        readonly title: string;
        readonly subtitle?: string | undefined;
        readonly hasClose?: boolean | undefined;
      }
    | undefined;
  readonly body: string;
}

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Drawer: {
      readonly props: DrawerProps;
      readonly children: readonly [];
    };
  }
}

const BODY = "Grace Hopper, Admin on Compilers. Joined in 1944.";
const drawer = (props: Partial<DrawerProps> = {}): Node => ({
  component: "Drawer",
  props: {
    isModal: true,
    drawer: {},
    header: { title: "Grace Hopper", subtitle: "Admin" },
    body: BODY,
    ...props,
  },
  children: [],
});

/**
 * The kit focuses the close button on open, with no pointer on the page yet,
 * so the focus is `:focus-visible` and the kit's tooltip opens on it.
 */
const CLOSE_TOOLTIP = {
  reason:
    "The kit's drawer focuses the close button on open, and the kit's tooltip opens on keyboard-visible focus; Astryx focuses the content area",
  differences: ['tooltip "Close": only the port draws it'],
} as const satisfies ExpectedDiff;

// Each case is an open drawer, drawn alone on its page.
export const cases: readonly Case[] = [
  { id: "drawer-default", width: 400, node: drawer() },
  {
    id: "drawer-side-start",
    width: 400,
    node: drawer({ drawer: { side: "start" } }),
  },
  ...([320, 560, "50%"] as const).map((width) => ({
    id: `drawer-width-${String(width).replace("%", "pct")}`,
    width: 400,
    node: drawer({ drawer: { width } }),
  })),
  {
    id: "drawer-no-scrim",
    width: 400,
    node: drawer({ hasScrim: false }),
  },
  ...([0, 2, 6] as const).map((padding) => ({
    id: `drawer-padding-${String(padding)}`,
    width: 400,
    node: drawer({ drawer: { padding } }),
  })),
  {
    id: "drawer-body-only",
    width: 400,
    node: drawer({ header: undefined }),
  },
  {
    id: "drawer-header-close",
    expectedDiff: CLOSE_TOOLTIP,
    width: 400,
    node: drawer({
      header: { title: "Grace Hopper", subtitle: "Admin", hasClose: true },
    }),
  },
  {
    // Below 640px the drawer leaves 56px of the page in sight.
    id: "drawer-phone",
    width: 360,
    viewport: 360,
    node: drawer(),
  },
  {
    id: "drawer-phone-full-width",
    width: 360,
    viewport: 360,
    node: drawer({ drawer: { experimental: { isFullWidthOnMobile: true } } }),
  },
];
