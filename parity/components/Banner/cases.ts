import type {
  BannerContainer,
  BannerElevation,
  BannerStatus,
  BannerProps as PortBannerProps,
} from "#astryx-effect/Banner.ts";
import type { Case, Child, Node, NodeOf } from "#parity/cases.ts";
import { LONG, STAR, text, vstack, W } from "#parity/shared/cases.ts";

type ButtonProps = NodeOf<"Button">["props"];

// Text title, description and icon, and buttons at the end.
type BannerProps = Omit<
  PortBannerProps<never>,
  "xstyle" | "title" | "description" | "icon" | "endContent" | "children"
> & {
  readonly title: string;
  readonly description?: string | undefined;
  readonly icon?: string | undefined;
  readonly endContent?: readonly ButtonProps[] | undefined;
};

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Banner: {
      readonly props: BannerProps;
      readonly children: readonly Child[];
    };
  }
}

const banner = (
  props: Partial<BannerProps> = {},
  ...children: Child[]
): Node => ({
  component: "Banner",
  props: {
    status: "error",
    title: "Action failed",
    description: "Downloads is read-only",
    ...props,
  },
  children,
});
const BANNER_STATUSES = [
  "info",
  "warning",
  "error",
  "success",
] as const satisfies readonly BannerStatus[];
const BANNER_CONTAINERS = [
  "card",
  "section",
] as const satisfies readonly BannerContainer[];
const BANNER_ELEVATIONS = [
  "low",
  "med",
  "high",
] as const satisfies readonly BannerElevation[];
const DISMISS = [{ label: "Dismiss" }] as const satisfies ButtonProps[];

export const cases: readonly Case[] = [
  {
    id: "banner-dismissable",
    width: W,
    node: banner({ description: undefined, isDismissable: true }),
  },
  {
    id: "banner-collapsed",
    width: W,
    node: banner({ collapsible: true }, text("One detail")),
  },
  {
    id: "banner-expanded",
    width: W,
    node: banner(
      {
        status: "warning",
        isDismissable: true,
        collapsible: { defaultIsOpen: true },
      },
      text("One detail"),
    ),
  },
  ...BANNER_STATUSES.map((status) => ({
    id: `banner-status-${status}`,
    width: W,
    node: banner({ status }),
  })),
  ...BANNER_CONTAINERS.map((container) => ({
    id: `banner-container-${container}`,
    width: W,
    node: banner({ container, endContent: DISMISS }),
  })),
  // Padded, so the shadow falls inside the screenshot.
  ...BANNER_ELEVATIONS.map((elevation) => ({
    id: `banner-elevation-${elevation}`,
    width: W,
    node: vstack({ padding: 6 }, banner({ elevation })),
  })),
  ...(["info", "success"] as const).map((status) => ({
    id: `banner-icon-${status}`,
    width: W,
    node: banner({ status, icon: STAR }),
  })),
  {
    id: "banner-title-only",
    width: W,
    node: banner({ description: undefined }),
  },
  {
    // A title with actions and no description centers in the row.
    id: "banner-single-line",
    width: W,
    node: banner({ description: undefined, endContent: DISMISS }),
  },
  {
    id: "banner-ghost-end",
    width: W,
    node: banner({ endContent: [{ label: "Retry", variant: "ghost" }] }),
  },
  {
    id: "banner-actions",
    width: 400,
    node: banner({
      status: "warning",
      endContent: [
        { label: "Cancel", variant: "ghost" },
        { label: "Discard" },
        { label: "Save", variant: "primary" },
      ],
    }),
  },
  {
    // The end area wraps below the text when the row is too narrow.
    id: "banner-narrow",
    width: 200,
    node: banner({ description: LONG, endContent: DISMISS }),
  },
  ...BANNER_STATUSES.map((status) => ({
    id: `banner-content-${status}`,
    width: W,
    node: banner({ status }, text("Details below the header.")),
  })),
  ...BANNER_CONTAINERS.map((container) => ({
    id: `banner-content-container-${container}`,
    width: W,
    node: banner({ container, endContent: DISMISS }, text("One detail.")),
  })),
  {
    id: "banner-content-elevated",
    width: W,
    node: vstack(
      { padding: 6 },
      banner({ elevation: "med" }, text("One detail.")),
    ),
  },
  {
    id: "banner-content-rows",
    width: 400,
    node: banner(
      {
        status: "success",
        title: "Upload ready",
        description: undefined,
        endContent: DISMISS,
      },
      vstack(
        { gap: 3 },
        text("https://example.com/i/one.png"),
        text("example dot com/i/one", { type: "supporting" }),
      ),
    ),
  },
];
