import type {
  LayoutContentProps,
  LayoutHeaderProps,
  LayoutPanelProps,
  LayoutProps as PortLayoutProps,
} from "#astryx-effect/Layout.ts";
import type { Case, Child, Node } from "#parity/cases.ts";
import { text } from "#parity/shared/cases.ts";

/** The layout's slots as nodes, which each host draws its own way. */
type LayoutProps = Omit<
  PortLayoutProps<never>,
  "header" | "content" | "footer" | "start" | "end" | "xstyle"
> & {
  readonly header?: Node | undefined;
  readonly start?: Node | undefined;
  readonly content?: Node | undefined;
  readonly end?: Node | undefined;
  readonly footer?: Node | undefined;
};

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Layout: {
      readonly props: LayoutProps;
      readonly children: readonly [];
    };
    readonly LayoutHeader: {
      readonly props: Omit<LayoutHeaderProps, "xstyle">;
      readonly children: readonly Child[];
    };
    readonly LayoutContent: {
      readonly props: Omit<LayoutContentProps, "xstyle">;
      readonly children: readonly Child[];
    };
    readonly LayoutPanel: {
      readonly props: Omit<LayoutPanelProps, "xstyle">;
      readonly children: readonly Child[];
    };
  }
}

const LAYOUT_W = 640;

const layout = (props: LayoutProps): Node => ({
  component: "Layout",
  props,
  children: [],
});

const header = (props: Omit<LayoutHeaderProps, "xstyle"> = {}): Node => ({
  component: "LayoutHeader",
  props,
  children: [text("Header")],
});

const content = (props: Omit<LayoutContentProps, "xstyle"> = {}): Node => ({
  component: "LayoutContent",
  props,
  children: [text("The content, a line long enough to show where it wraps.")],
});

const panel = (
  label: string,
  props: Omit<LayoutPanelProps, "xstyle"> = {},
): Node => ({
  component: "LayoutPanel",
  props: { width: 160, ...props },
  children: [text(label)],
});

const start = (props: Omit<LayoutPanelProps, "xstyle"> = {}) =>
  panel("Start", props);
const end = (props: Omit<LayoutPanelProps, "xstyle"> = {}) =>
  panel("End", props);

export const cases: readonly Case[] = [
  {
    id: "layout-start",
    width: LAYOUT_W,
    node: layout({ start: start(), content: content() }),
  },
  {
    id: "layout-end",
    width: LAYOUT_W,
    node: layout({ content: content(), end: end() }),
  },
  {
    id: "layout-start-end",
    width: LAYOUT_W,
    node: layout({ start: start(), content: content(), end: end() }),
  },
  {
    id: "layout-panel-divider",
    width: LAYOUT_W,
    node: layout({
      start: start({ hasDivider: true }),
      content: content(),
      end: end({ hasDivider: true }),
    }),
  },
  {
    id: "layout-panel-header-divider",
    width: LAYOUT_W,
    node: layout({
      header: header({ hasDivider: true }),
      start: start({ hasDivider: true, role: "navigation" }),
      content: content({ role: "main" }),
    }),
  },
  {
    id: "layout-panel-header",
    width: LAYOUT_W,
    node: layout({
      header: header(),
      start: start(),
      content: content(),
    }),
  },
  {
    id: "layout-panel-padding-0",
    width: LAYOUT_W,
    node: layout({
      start: start({ hasDivider: true, padding: 0 }),
      content: content(),
    }),
  },
  {
    id: "layout-panel-padding-2",
    width: LAYOUT_W,
    node: layout({
      start: start({ padding: 2 }),
      content: content({ padding: 4 }),
      end: end({ padding: 4, role: "complementary" }),
    }),
  },
  {
    id: "layout-panel-layout-padding-0",
    width: LAYOUT_W,
    node: layout({
      padding: 0,
      start: start({ hasDivider: true }),
      content: content(),
    }),
  },
  {
    id: "layout-panel-width-string",
    width: LAYOUT_W,
    node: layout({ start: start({ width: "30%" }), content: content() }),
  },
  {
    id: "layout-content-width",
    width: LAYOUT_W,
    node: layout({
      contentWidth: 320,
      header: header({ hasDivider: true }),
      content: content(),
    }),
  },
  {
    id: "layout-content-width-start",
    width: LAYOUT_W,
    node: layout({
      contentWidth: 480,
      header: header({ hasDivider: true }),
      start: start({ hasDivider: true }),
      content: content(),
    }),
  },
  {
    id: "layout-content-width-end",
    width: LAYOUT_W,
    node: layout({
      contentWidth: "30rem",
      start: undefined,
      content: content({ padding: 4 }),
      end: end({ hasDivider: true }),
    }),
  },
  {
    id: "layout-content-width-start-end",
    width: LAYOUT_W,
    node: layout({
      contentWidth: 560,
      start: start({ hasDivider: true }),
      content: content(),
      end: end({ hasDivider: true }),
    }),
  },
  {
    id: "layout-content-width-percent",
    width: LAYOUT_W,
    node: layout({
      contentWidth: "60%",
      header: header({ hasDivider: true }),
      content: content(),
    }),
  },
];
