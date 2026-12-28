import { spacingVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { Badge } from "astryx-effect/Badge.ts";
import { Button, type ButtonVariant } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { Center } from "astryx-effect/Center.ts";
import { CodeBlock, CopyCode } from "astryx-effect/CodeBlock.ts";
import { Divider } from "astryx-effect/Divider.ts";
import { svg } from "astryx-effect/glyph.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { IconButton } from "astryx-effect/IconButton.ts";
import { Layout, LayoutContent, LayoutPanel } from "astryx-effect/Layout.ts";
import { Outline } from "astryx-effect/Outline.ts";
import { Section } from "astryx-effect/Section.ts";
import { pixel, Table } from "astryx-effect/Table.ts";
import { makeTabList } from "astryx-effect/TabList.ts";
import { Text } from "astryx-effect/Text.ts";
import { showToast, ToastProvider } from "astryx-effect/Toast.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as HtmlSubscription from "effect/ui/html/HtmlSubscription";
import * as UiSchema from "effect/ui/UiSchema";
import {
  ExternalLink as ExternalLinkSvg,
  Maximize2 as Maximize2Svg,
  Plus as PlusSvg,
} from "lucide-static";

const ExternalLink = svg(ExternalLinkSvg);
const Maximize2 = svg(Maximize2Svg);
const Plus = svg(PlusSvg);

const NARROW_QUERY = "(max-width: 768px)";

const SECTIONS = [
  { id: "usage", label: "Usage", level: 2 },
  { id: "best-practices", label: "Best practices", level: 3 },
  { id: "examples", label: "Examples", level: 2 },
];

const BEST_PRACTICES = [
  {
    isDo: true,
    text: "Convey clear action hierarchy: Each surface should only have 1 primary button. A majority of buttons should be in default or flat style.",
  },
  {
    isDo: true,
    text: "Promote clarity: Consider labels alongside icons where appropriate.",
  },
  {
    isDo: false,
    text: "Overuse primary or special buttons: Overusing colored buttons will result in a page with less intentionality, create visual confusion and a lack of page hierarchy.",
  },
];

const ExampleId = Schema.Literals(["semantics", "badge"]);
const CopyStatus = Schema.Literals(["idle", "copied", "failed"]);

interface Example {
  readonly id: typeof ExampleId.Type;
  readonly title: string;
  readonly description: string;
  readonly code: string;
  readonly preview: readonly {
    readonly label: string;
    readonly variant: ButtonVariant;
  }[];
}

const EXAMPLES: readonly Example[] = [
  {
    id: "semantics",
    title: "Semantics",
    description:
      "We have four semantic buttons types: flat, default, primary, and destructive. Flat buttons are used to limit visual prominence, whereas primary emphasizes a single action. Use destructive for deletions that trigger dialog confirmations.",
    code: `<Button label="Flat" variant="ghost" />
<Button label="Default" variant="secondary" />
<Button label="Primary" variant="primary" />
<Button label="Destructive" variant="destructive" />`,
    preview: [
      { label: "Flat", variant: "ghost" },
      { label: "Default", variant: "secondary" },
      { label: "Primary", variant: "primary" },
      { label: "Destructive", variant: "destructive" },
    ],
  },
  {
    id: "badge",
    title: "Default button with badge",
    description:
      "Buttons can include a badge to highlight new or updated actions.",
    code: `<Button
  label="Button"
  variant="secondary"
  endContent={<Badge label="New" variant="info" />}
/>`,
    preview: [{ label: "Button", variant: "secondary" }],
  },
];

const ExampleTab = Schema.Literals(["description", "code"]);

const ExampleTabList = makeTabList({ value: ExampleTab });

const DemoAction = Schema.Literals(["craft", "cli", "fullscreen", "preview"]);

const DEMO_TOASTS: Record<typeof DemoAction.Type, string> = {
  craft: "Demo: this example would open in Craft here",
  cli: "Demo: this example would be sent to the CLI here",
  fullscreen: "Demo: this example would open full screen here",
  preview: "Demo: the button's action would run here",
};

const PAGE_TITLE_OFFSET = `calc(2.5 * ${spacingVars["--spacing-12"]})`;

const styles = stylex.create({
  outlinePanel: {
    position: "sticky",
    top: spacingVars["--spacing-6"],
    alignSelf: "start",
    paddingBlockStart: PAGE_TITLE_OFFSET,
  },
  fill: { flexGrow: 1 },
  tabStrip: { marginInlineStart: `calc(-1 * ${spacingVars["--spacing-3"]})` },
});

const DocumentationDesignMessage = UiSchema.TaggedEnum({
  ChangedViewport: { isNarrow: Schema.Boolean },
  SelectedExampleTab: { example: ExampleId, tab: ExampleTab },
  PressedCopy: { example: ExampleId, code: Schema.String },
  ChangedCopyStatus: { example: ExampleId, status: CopyStatus },
  PressedDemoAction: { action: DemoAction },
});

export const DocumentationDesign = Html.component({
  name: "DocumentationDesign",
  model: Schema.Struct({
    // Narrow first, as Astryx's `useMediaQuery(…, true)`: the server render
    // reads well at every width, and the browser then reports its own.
    isNarrow: Schema.Boolean,
    exampleTabs: Schema.Struct({ semantics: ExampleTab, badge: ExampleTab }),
    copied: Schema.Struct({ example: ExampleId, status: CopyStatus }),
  }),
  message: DocumentationDesignMessage,
}).make({
  init: () => ({
    isNarrow: true,
    exampleTabs: {
      semantics: "description" as const,
      badge: "description" as const,
    },
    copied: { example: "semantics" as const, status: "idle" as const },
  }),
  update: {
    ChangedViewport: ($, { isNarrow }) => $.evolve({ isNarrow }),
    SelectedExampleTab: ($, { example, tab }) =>
      $.evolve({ exampleTabs: { ...$.model.exampleTabs, [example]: tab } }),
    PressedCopy: ($, { example, code }) =>
      $.run(
        CopyCode.make({ code }).pipe(
          Command.map((status) =>
            DocumentationDesignMessage.ChangedCopyStatus({ example, status }),
          ),
        ),
      ),
    ChangedCopyStatus: ($, { example, status }) =>
      $.evolve({ copied: { example, status } }),
    // Demo only: replace this toast with the call that performs the action.
    PressedDemoAction: ($, { action }) =>
      $.send(
        ToastProvider,
        showToast({ body: DEMO_TOASTS[action], uniqueID: action }),
      ),
  },
  subscriptions: () => [
    HtmlSubscription.onMediaQuery(NARROW_QUERY, (isNarrow) =>
      DocumentationDesignMessage.ChangedViewport({ isNarrow }),
    ),
  ],
  view: (h, model) => {
    const demo = (action: typeof DemoAction.Type) =>
      DocumentationDesignMessage.PressedDemoAction({ action });
    const outline = (key: string) => Outline(h, { key, items: SECTIONS });
    const newBadge = () => Badge(h, { label: "New", variant: "info" });

    const exampleCard = ({ id, title, description, code, preview }: Example) =>
      Card(h, { padding: 0 }).children(
        Section(
          h,
          { padding: 3, variant: "transparent" },
          HStack(h, { gap: 3, vAlign: "center", wrap: "wrap" }).children(
            Text(h, {
              type: "body",
              weight: "medium",
              xstyle: styles.fill,
            }).children(title),
            HStack(h, { gap: 1, vAlign: "center", wrap: "wrap" }).children(
              Button(h, {
                label: "Open in Craft",
                variant: "ghost",
                size: "sm",
                icon: Icon(h, { icon: ExternalLink, size: "sm" }),
                onPress: demo("craft"),
              }),
              Button(h, {
                label: "Send to CLI",
                variant: "ghost",
                size: "sm",
                onPress: demo("cli"),
              }),
              IconButton(h, {
                label: "Fullscreen",
                variant: "ghost",
                size: "sm",
                icon: Icon(h, { icon: Maximize2, size: "sm" }),
                onPress: demo("fullscreen"),
              }),
            ),
          ),
        ),
        Center(h, { height: 280 }).children(
          HStack(h, {
            gap: 3,
            vAlign: "center",
            hAlign: "center",
            wrap: "wrap",
          }).children(
            preview.map(({ label, variant }) =>
              Button(h, {
                label,
                variant,
                endContent: id === "badge" ? newBadge() : undefined,
                onPress: demo("preview"),
              }),
            ),
          ),
        ),
        Section(
          h,
          {
            variant: "muted",
            padding: 3,
            dividers: ["top"],
          },
          VStack(h, { gap: 3 }).children(
            ExampleTabList(
              h,
              {
                key: id,
                "aria-label": `${title} details`,
                size: "sm",
                xstyle: styles.tabStrip,
                props: { value: model.exampleTabs[id] },
                onEmit: {
                  Selected: ({ value }) =>
                    DocumentationDesignMessage.SelectedExampleTab({
                      example: id,
                      tab: value,
                    }),
                },
              },
              [
                { value: "description", label: "Description" },
                { value: "code", label: "Code" },
              ],
            ),
            model.exampleTabs[id] === "description"
              ? Text(h, { type: "body" }).children(description)
              : CodeBlock(h, {
                  code,
                  language: "tsx",
                  width: "100%",
                  onCopyPress: DocumentationDesignMessage.PressedCopy({
                    example: id,
                    code,
                  }),
                  copyStatus:
                    model.copied.example === id ? model.copied.status : "idle",
                }),
          ),
        ),
      );

    return Layout(h, {
      height: "auto",
      contentWidth: 960,
      end:
        !model.isNarrow &&
        LayoutPanel(h, {
          isScrollable: false,
          label: "On this page",
          role: "complementary",
          xstyle: styles.outlinePanel,
        }).children(outline("rail")),
      content: LayoutContent(h, {
        role: "main",
        isScrollable: false,
        padding: 8,
      }).children(
        VStack(h, { gap: 8 }).children(
          VStack(h, { gap: 2 }).children(
            Text(h, { as: "h1", type: "display-1" }).children("Button"),
            Text(h, { type: "supporting", color: "secondary" }).children(
              "March 30, 2026 · Updated 5:40 p.m. PST",
            ),
            model.isNarrow && outline("top"),
          ),
          Card(h, { variant: "muted", padding: 0 }).children(
            Center(h, { height: 360 }).children(
              Button(h, {
                label: "Button",
                variant: "secondary",
                icon: Icon(h, { icon: Plus, size: "sm" }),
                endContent: newBadge(),
                onPress: demo("preview"),
              }),
            ),
          ),
          VStack(h, { gap: 4 }).children(
            Heading(h, { level: 2 }).attr("id", "usage").children("Usage"),
            Text(h, { type: "large", weight: "normal" }).children(
              "Buttons provide visual cues for actions and events. These fundamental components allow users to commit actions and navigate a page flow. Use a Button when a user needs to submit a form, start a new task or action, or trigger a new UI element to appear on the page.",
            ),
            Heading(h, { level: 3 })
              .attr("id", "best-practices")
              .children("Best practices"),
            Table(h, {
              "aria-label": "Best practices",
              data: BEST_PRACTICES,
              idKey: "text",
              dividers: "none",
              density: "spacious",
              columns: [
                {
                  key: "isDo",
                  header: "Guidance",
                  width: pixel(125),
                  renderCell: ({ isDo }) =>
                    Badge(h, {
                      label: isDo ? "Do" : "Don't",
                      variant: isDo ? "success" : "error",
                    }),
                },
                {
                  key: "text",
                  header: "Practices",
                  renderCell: ({ text }) =>
                    Text(h, { type: "body", textWrap: "wrap" }).children(text),
                },
              ],
            }),
          ),
          Divider(h),
          VStack(h, { gap: 4 }).children(
            Heading(h, { level: 2 })
              .attr("id", "examples")
              .children("Examples"),
            Text(h, { type: "large", weight: "normal" }).children(
              "Explore common configurations, variations, and states for this component.",
            ),
          ),
          VStack(h, { gap: 8 }).children(EXAMPLES.map(exampleCard)),
        ),
      ),
    });
  },
});
