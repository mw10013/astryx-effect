import { spacingVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { CodeBlock, CopyCode } from "astryx-effect/CodeBlock.ts";
import { Divider } from "astryx-effect/Divider.ts";
import { DropdownMenu } from "astryx-effect/DropdownMenu.ts";
import { svg } from "astryx-effect/glyph.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { Layout, LayoutContent, LayoutPanel } from "astryx-effect/Layout.ts";
import { List } from "astryx-effect/List.ts";
import { Outline } from "astryx-effect/Outline.ts";
import { Text } from "astryx-effect/Text.ts";
import { showToast, ToastProvider } from "astryx-effect/Toast.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as HtmlSubscription from "effect/ui/html/HtmlSubscription";
import * as UiSchema from "effect/ui/UiSchema";
import {
  ChevronDown as ChevronDownSvg,
  Clipboard as ClipboardSvg,
  Sparkles as SparklesSvg,
} from "lucide-static";

const ChevronDown = svg(ChevronDownSvg);
const Clipboard = svg(ClipboardSvg);
const Sparkles = svg(SparklesSvg);

const NARROW_QUERY = "(max-width: 768px)";

const SECTIONS = [
  { id: "prerequisites", label: "Prerequisites", level: 2 },
  { id: "install-package", label: "Install the package", level: 2 },
  { id: "configure-theming", label: "Configure theming", level: 2 },
  { id: "next-steps", label: "Next steps", level: 2 },
];

const PROMPT =
  "Help me get set up with Product Name. Based on my project, do the following: 1. Install @astryxdesign/core and import its precompiled reset.css and astryx.css once at the app entry point. 2. Wrap my app in Theme with a theme package such as @astryxdesign/theme-neutral. 3. Replace one existing component with an Astryx equivalent.";

const COPIES = {
  prompt: `${PROMPT} After setup, suggest relevant next steps based on my project.`,
  install: "npm install @astryxdesign/core",
  styles: `import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';`,
  component: `import { Button } from '@astryxdesign/core/Button';

export default function App() {
  return <Button label="Hello Astryx" variant="primary" />;
}`,
  theme: `import { Theme } from '@astryxdesign/core/theme';
import { neutralTheme } from '@astryxdesign/theme-neutral/built';
import '@astryxdesign/theme-neutral/theme.css';

export default function App({ children }) {
  return <Theme theme={neutralTheme}>{children}</Theme>;
}`,
};

const Copy = Schema.Literals([
  "prompt",
  "install",
  "styles",
  "component",
  "theme",
]);
const CopyStatus = Schema.Literals(["idle", "copied", "failed"]);

const PROMPT_LABELS = {
  idle: "Copy prompt",
  copied: "Copied",
  failed: "Copy failed",
} as const;

const PROMPT_TARGETS = [
  { value: "v0", label: "Open in v0" },
  { value: "Claude", label: "Open in Claude" },
  { value: "ChatGPT", label: "Open in ChatGPT" },
  { value: "Cursor", label: "Open in Cursor" },
];

const PAGE_TITLE_OFFSET = `calc(2.5 * ${spacingVars["--spacing-12"]})`;

const styles = stylex.create({
  outlinePanel: {
    position: "sticky",
    top: spacingVars["--spacing-6"],
    alignSelf: "start",
    paddingBlockStart: PAGE_TITLE_OFFSET,
  },
  fill: { flexGrow: 1 },
});

const DocumentationTechnicalMessage = UiSchema.TaggedEnum({
  ChangedViewport: { isNarrow: Schema.Boolean },
  PressedCopy: { copy: Copy },
  ChangedCopyStatus: { copy: Copy, status: CopyStatus },
  RequestedPromptMenu: { open: Schema.Boolean },
  PickedPromptTarget: { target: Schema.String },
});

export const DocumentationTechnical = Html.component({
  name: "DocumentationTechnical",
  model: Schema.Struct({
    // Null until the browser answers: the server render is one column, which
    // reads well at every width, and has no copy buttons, which need script.
    isNarrow: Schema.NullOr(Schema.Boolean),
    copied: Schema.Struct({ copy: Copy, status: CopyStatus }),
    isPromptMenuOpen: Schema.Boolean,
  }),
  message: DocumentationTechnicalMessage,
  restore: false,
}).make({
  init: () => ({
    isNarrow: null,
    copied: { copy: "prompt" as const, status: "idle" as const },
    isPromptMenuOpen: false,
  }),
  update: {
    ChangedViewport: ($, { isNarrow }) => $.evolve({ isNarrow }),
    PressedCopy: ($, { copy }) =>
      $.run(
        CopyCode.make({ code: COPIES[copy] }).pipe(
          Command.map((status) =>
            DocumentationTechnicalMessage.ChangedCopyStatus({ copy, status }),
          ),
        ),
      ),
    ChangedCopyStatus: ($, { copy, status }) =>
      $.evolve({ copied: { copy, status } }),
    RequestedPromptMenu: ($, { open }) => $.evolve({ isPromptMenuOpen: open }),
    // Demo only: replace this toast with the link that opens the prompt.
    PickedPromptTarget: ($, { target }) =>
      $.send(
        ToastProvider,
        showToast({
          body: `Demo: this would open the prompt in ${target} here`,
          uniqueID: `open-${target}`,
        }),
      ),
  },
  subscriptions: () => [
    HtmlSubscription.onMediaQuery(NARROW_QUERY, (isNarrow) =>
      DocumentationTechnicalMessage.ChangedViewport({ isNarrow }),
    ),
  ],
  view: (h, model) => {
    const isInteractive = model.isNarrow !== null;
    const isWide = model.isNarrow === false;
    const statusOf = (copy: typeof Copy.Type) =>
      model.copied.copy === copy ? model.copied.status : "idle";
    const promptStatus = statusOf("prompt");

    const outline = (key: string) => Outline(h, { key, items: SECTIONS });
    const codeBlock = (copy: typeof Copy.Type, language: string) =>
      CodeBlock(h, {
        code: COPIES[copy],
        language,
        width: "100%",
        onCopyPress: DocumentationTechnicalMessage.PressedCopy({ copy }),
        hasCopyButton: isInteractive,
        copyStatus: statusOf(copy),
      });
    // A string label cuts at one line; an element wraps on a narrow screen.
    const bullets = (labels: readonly string[]) =>
      List(
        h,
        { density: "compact", listStyle: "disc" },
        labels.map((label) => ({ label: h.span.children(label) })),
      );
    const sectionHeading = (index: number) => {
      const section = SECTIONS[index];
      return Heading(h, { level: 2 })
        .attr("id", section?.id)
        .children(section?.label);
    };
    const stepTitle = (title: string) =>
      Text(h, { type: "body", weight: "bold" }).children(title);

    const promptCard = Card(h).children(
      VStack(h, { gap: 3 }).children(
        HStack(h, { wrap: "wrap", gap: 2, vAlign: "center" }).children(
          HStack(h, {
            gap: 2,
            vAlign: "center",
            xstyle: styles.fill,
          }).children(
            Icon(h, { icon: Sparkles, size: "sm", color: "secondary" }),
            Text(h, { type: "body", weight: "semibold" }).children(
              "AI Assistance",
            ),
          ),
          isInteractive &&
            Button(h, {
              label: PROMPT_LABELS[promptStatus],
              variant: "ghost",
              size: "sm",
              icon: Icon(h, {
                icon: promptStatus === "copied" ? "check" : Clipboard,
                size: "sm",
              }),
              onPress: DocumentationTechnicalMessage.PressedCopy({
                copy: "prompt",
              }),
            }).key("copy"),
          DropdownMenu(h, {
            key: "open-in",
            props: { open: model.isPromptMenuOpen, items: PROMPT_TARGETS },
            onEmit: {
              RequestedOpen: () =>
                DocumentationTechnicalMessage.RequestedPromptMenu({
                  open: true,
                }),
              RequestedClose: () =>
                DocumentationTechnicalMessage.RequestedPromptMenu({
                  open: false,
                }),
              Picked: ({ value }) =>
                DocumentationTechnicalMessage.PickedPromptTarget({
                  target: value,
                }),
              Highlighted: () => undefined,
              RequestedQuery: () => undefined,
              Settled: () => undefined,
            },
            items: PROMPT_TARGETS.map(({ value }) => ({ value })),
            renderTrigger: ({ trigger }) =>
              Button(h, {
                label: "More options",
                variant: "ghost",
                size: "sm",
                isIconOnly: true,
                icon: Icon(h, { icon: ChevronDown, size: "sm" }),
                element: trigger({ element: h.button }),
              }),
          }),
        ),
        Text(h, { type: "body", color: "secondary" }).children(PROMPT),
      ),
    );

    const install = VStack(h, { gap: 4 }).children(
      sectionHeading(1),
      Text(h, { type: "body" }).children(
        "Every project starts with installing the core package. This gives you access to all components, tokens, and utilities.",
      ),
      VStack(h, { gap: 2 }).children(
        stepTitle("Step 1: Install the core package"),
        codeBlock("install", "bash"),
      ),
      VStack(h, { gap: 2 }).children(
        stepTitle("Step 2: Import the precompiled styles"),
        Text(h, { type: "body", color: "secondary" }).children(
          "Astryx ships precompiled CSS, so there is no build plugin to configure. Import the reset and component stylesheets once at your app entry point.",
        ),
        codeBlock("styles", "tsx"),
      ),
      VStack(h, { gap: 2 }).children(
        stepTitle("Step 3: Import your first component"),
        codeBlock("component", "tsx"),
      ),
    );

    return Layout(h, {
      height: "auto",
      contentWidth: 960,
      end:
        isWide &&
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
            Text(h, { as: "h1", type: "display-1" }).children(
              "Getting started with Product Name",
            ),
            Text(h, { type: "supporting", color: "secondary" }).children(
              "Last updated March 30, 2026",
            ),
            !isWide && outline("top"),
          ),
          promptCard,
          VStack(h, { gap: 4 }).children(
            sectionHeading(0),
            bullets([
              "Node.js 18+",
              "React 19 or later",
              "A package manager (npm, yarn, or pnpm)",
            ]),
          ),
          Divider(h),
          install,
          Divider(h),
          VStack(h, { gap: 4 }).children(
            sectionHeading(2),
            Text(h, { type: "body" }).children(
              "Astryx ships with a default theme that works out of the box. To customize colors, typography, and spacing, install a theme package, import its stylesheet, and wrap your app in Theme.",
            ),
            codeBlock("theme", "tsx"),
            Text(h, { type: "body", color: "secondary" }).children(
              "See the theming guide for the full list of customizable tokens.",
            ),
          ),
          Divider(h),
          VStack(h, { gap: 4 }).children(
            sectionHeading(3),
            bullets([
              "Fundamental concepts — How theming, layout, and composition work",
              "Component API reference — Props, variants, and examples for every component",
              "Accessibility — Built-in a11y features and ARIA patterns",
              "CLI tools — Scaffold projects and manage templates",
              "Design tokens — Colors, spacing, typography, and sizing",
            ]),
          ),
        ),
      ),
    });
  },
});
