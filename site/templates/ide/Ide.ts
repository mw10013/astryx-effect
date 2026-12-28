// Copyright (c) Meta Platforms, Inc. and affiliates.
// Sample code, data and layout from Astryx 0.7.35 templates/pages/ide/page.tsx.
import { stackItem } from "@astryxdesign/core/Stack/stackItem.stylex";
import * as stylex from "@stylexjs/stylex";
import { Button } from "astryx-effect/Button.ts";
import { CodeBlock } from "astryx-effect/CodeBlock.ts";
import { svg } from "astryx-effect/glyph.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { Layout, LayoutContent, LayoutPanel } from "astryx-effect/Layout.ts";
import { List } from "astryx-effect/List.ts";
import { MetadataList } from "astryx-effect/MetadataList.ts";
import { ResizeHandle } from "astryx-effect/ResizeHandle.ts";
import { SegmentedControl } from "astryx-effect/SegmentedControl.ts";
import { TabList } from "astryx-effect/TabList.ts";
import { Text } from "astryx-effect/Text.ts";
import { TextInput } from "astryx-effect/TextInput.ts";
import { showToast, ToastProvider } from "astryx-effect/Toast.ts";
import { TreeList, type TreeListItemData } from "astryx-effect/TreeList.ts";
import { VisuallyHidden } from "astryx-effect/VisuallyHidden.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as HtmlSubscription from "effect/ui/html/HtmlSubscription";
import * as UiSchema from "effect/ui/UiSchema";
import { Clock, File, Folder, Search } from "lucide-static";
const EDITOR_CODE = `import {useState, useCallback} from 'react';
import {Button} from '@astryxdesign/core/Button';
import {Text} from '@astryxdesign/core/Text';

const containerStyle = {
  display: 'flex',
  flexDirection: 'column',
  gap: 8,
  padding: 16,
};
const counterStyle = {
  fontSize: 48,
  fontWeight: 700,
  fontVariantNumeric: 'tabular-nums',
};

export default function Counter() {
  const [count, setCount] = useState(0);

  const increment = useCallback(() => {
    setCount(prev => prev + 1);
  }, []);

  const reset = useCallback(() => {
    setCount(0);
  }, []);

  return (
    <div style={containerStyle}>
      <Text type="label">Counter</Text>
      <span style={counterStyle}>
        {count}
      </span>
      <Button label="Increment" onClick={increment} />
      <Button label="Reset" variant="secondary" onClick={reset} />
    </div>
  );
}`;

const TERMINAL_OUTPUT = `$ yarn dev
yarn run v1.22.22
$ next dev
   \u25B2 Next.js 15.5.15
   - Local:   http://localhost:3000

 \u2713 Ready in 2.4s
 \u25CB Compiling /counter ...
 \u2713 Compiled /counter in 1.2s (847 modules)
 GET /counter 200 in 1340ms

$ `;
const PROPERTIES = [
  { label: "Type", value: "React Component" },
  { label: "Language", value: "TypeScript" },
  { label: "Lines", value: "42" },
  { label: "Size", value: "1.2 KB" },
  { label: "Last modified", value: "2 hours ago" },
  { label: "Imports", value: "4 modules" },
  { label: "Exports", value: "1 default" },
  { label: "Hooks", value: "useState, useCallback" },
];

const HISTORY_ITEMS = [
  { label: "Opened Counter.tsx", time: "2 min ago" },
  { label: "Opened Layout.tsx", time: "6 min ago" },
  { label: "Viewed tokens.ts", time: "11 min ago" },
];

const styles = stylex.create({
  code: { height: "100%", borderWidth: 0, borderRadius: 0 },
  editor: { minHeight: 0, overflow: "auto" },
  inset: { paddingInlineEnd: "var(--spacing-2)" },
  terminal: { flexShrink: 0, overflow: "hidden" },
  output: { display: "grid", minHeight: 0, overflow: "hidden" },
  tabs: { paddingTop: "var(--spacing-2)" },
  metadata: { gap: "var(--spacing-1) var(--spacing-3)" },
  actions: { marginTop: "auto" },
});
const search = svg(Search);
const clock = svg(Clock);
const documentIcon = svg(File);
const folderIcon = svg(Folder);
const Panel = Schema.Literals(["files", "properties", "terminal"]);
const Region = Schema.Struct({
  size: Schema.Number,
  collapsed: Schema.Boolean,
});
const limits = {
  files: { minSize: 160, maxSize: 400, collapsedSize: 50 },
  properties: { minSize: 180, maxSize: 500, collapsedSize: 50 },
  terminal: { minSize: 80, collapsedSize: 40, direction: "vertical" },
} as const;
const Message = UiSchema.TaggedEnum({
  Resize: { panel: Panel, size: Schema.Number },
  Toggle: { panel: Panel, collapsed: Schema.Boolean },
  Mobile: { mobile: Schema.Boolean },
  File: { name: Schema.String },
  Section: { value: Schema.String },
  Tab: { value: Schema.String },
  Demo: { body: Schema.String, id: Schema.String },
});
export const Ide = Html.component({
  name: "Ide",
  model: Schema.Struct({
    mobile: Schema.Boolean,
    file: Schema.String,
    section: Schema.String,
    tab: Schema.String,
    panels: Schema.Struct({
      files: Region,
      properties: Region,
      terminal: Region,
    }),
  }),
  message: Message,
}).make({
  init: () => ({
    mobile: false,
    file: "Counter.tsx",
    section: "properties",
    tab: "terminal",
    panels: {
      files: { size: 256, collapsed: false },
      properties: { size: 320, collapsed: false },
      terminal: { size: 300, collapsed: false },
    },
  }),
  update: {
    Resize: ($, { panel, size }) =>
      $.evolve({ panels: (p) => ({ ...p, [panel]: { ...p[panel], size } }) }),
    Toggle: ($, { panel, collapsed }) =>
      $.evolve({
        panels: (p) => ({ ...p, [panel]: { ...p[panel], collapsed } }),
      }),
    Mobile: ($, { mobile }) => $.evolve({ mobile: () => mobile }),
    File: ($, { name }) => $.evolve({ file: () => name }),
    Section: ($, { value }) => $.evolve({ section: () => value }),
    Tab: ($, { value }) => $.evolve({ tab: () => value }),
    Demo: ($, { id, body }) =>
      $.send(
        ToastProvider,
        showToast({ uniqueID: id, body: `Demo: ${body} here` }),
      ),
  },
  subscriptions: () => [
    HtmlSubscription.onMediaQuery("(max-width: 768px)", (mobile) =>
      Message.Mobile({ mobile }),
    ),
  ],
  view: (h, { panels, mobile, file, section, tab }) => {
    const region = (panel: typeof Panel.Type) => ({
      ...limits[panel],
      ...panels[panel],
      collapsible: true,
    });
    const handle = (panel: typeof Panel.Type, label: string) =>
      ResizeHandle(h, {
        key: panel,
        label,
        resizable: region(panel),
        hasDivider: true,
        isAlwaysVisible: false,
        isReversed: panel !== "files",
        onEmit: {
          Resized: ({ size }) => Message.Resize({ panel, size }),
          Toggled: ({ collapsed }) => Message.Toggle({ panel, collapsed }),
          Committed: () => undefined,
        },
      });
    const entry = (
      id: string,
      children?: readonly TreeListItemData<typeof Message.Type>[],
    ): TreeListItemData<typeof Message.Type> => ({
      id,
      label: Text(h, { maxLines: 1 }).children(id),
      startContent: Icon(h, {
        icon: children ? folderIcon : documentIcon,
        size: "xsm",
      }),
      ...(children
        ? { isExpanded: true, children }
        : { onPress: Message.File({ name: id }) }),
    });
    const files = () =>
      LayoutPanel(h, {
        resizable: region("files"),
        hasDivider: false,
        padding: 4,
      }).children(
        VStack(h, { gap: 2 }).children(
          TextInput(h, {
            label: "Search files",
            isLabelHidden: true,
            props: { value: "" },
            placeholder: "Search",
            size: "md",
            startIcon: search,
          }),
          TreeList(h, {
            "aria-label": "Files",
            density: "compact",
            items: [
              entry("src", [
                entry("components", [
                  entry("Counter.tsx"),
                  entry("Header.tsx"),
                  entry("Layout.tsx"),
                ]),
                entry("pages", [entry("index.tsx"), entry("about.tsx")]),
                entry("styles", [entry("tokens.ts"), entry("theme.ts")]),
              ]),
              entry("package.json"),
              entry("tsconfig.json"),
              entry("next.config.mjs"),
            ],
          }),
        ),
      );
    const action = (label: string, id: string, body: string) =>
      Button(h, {
        label,
        size: "sm",
        variant: "secondary",
        onPress: Message.Demo({ body, id }),
      });
    const properties = () =>
      LayoutPanel(h, {
        resizable: region("properties"),
        padding: 4,
        hasDivider: false,
      }).children(
        VStack(h, { gap: 3, height: "100%" }).children(
          SegmentedControl(
            h,
            {
              label: "Properties panel sections",
              size: "sm",
              layout: "fill",
              props: { value: section },
              onEmit: { Picked: ({ value }) => Message.Section({ value }) },
            },
            [
              { value: "properties", label: "Properties" },
              { value: "history", label: "History" },
            ],
          ),
          section === "properties"
            ? VStack(h, {
                gap: 3,
                xstyle: stackItem({ size: "fill" }),
              }).children(
                VStack(h, { gap: 1 }).children(
                  Heading(h, {
                    level: 3,
                    accessibilityLevel: 2,
                    maxLines: 1,
                  }).children(file),
                  Text(h, {
                    color: "secondary",
                    type: "supporting",
                    maxLines: 1,
                  }).children(`src/components/${file}`),
                ),
                MetadataList(
                  h,
                  { xstyle: styles.metadata },
                  PROPERTIES.map(({ label, value }) => ({
                    label,
                    children: value,
                  })),
                ),
                VStack(h, { gap: 2, xstyle: styles.actions }).children(
                  action(
                    "Format Document",
                    "format",
                    `${file} would be formatted`,
                  ),
                  action(
                    "Go to Definition",
                    "go-to-definition",
                    "the definition would open",
                  ),
                  action(
                    "Find References",
                    "find-references",
                    "references would be listed",
                  ),
                ),
              )
            : List(
                h,
                {},
                HISTORY_ITEMS.map(({ label, time }) => ({
                  label,
                  startContent: Icon(h, {
                    icon: clock,
                    size: "xsm",
                    color: "secondary",
                  }),
                  endContent: Text(h, {
                    type: "supporting",
                    color: "secondary",
                    maxLines: 1,
                  }).children(time),
                })),
              ),
        ),
      );
    const block = (terminal: boolean) =>
      CodeBlock(h, {
        code: terminal ? TERMINAL_OUTPUT : EDITOR_CODE,
        language: terminal ? "bash" : "typescript",
        container: "section",
        hasLanguageLabel: false,
        hasLineNumbers: !terminal,
        highlightLines: terminal ? undefined : [21],
        hasCopyButton: false,
        size: "sm",
        width: "100%",
        xstyle: styles.code,
      });
    const fill = stackItem({ size: "fill" });
    const terminal = () =>
      VStack(h, {
        height: panels.terminal.size,
        xstyle: styles.terminal,
      }).children(
        TabList(
          h,
          {
            "aria-label": "Terminal panel",
            size: "sm",
            hasDivider: false,
            xstyle: styles.tabs,
            props: { value: tab },
            onEmit: { Selected: ({ value }) => Message.Tab({ value }) },
          },
          ["Terminal", "Problems", "Output", "Debug"].map((label) => ({
            label,
            value: label.toLowerCase(),
          })),
        ),
        VStack(h, {
          xstyle: [fill, styles.output, !mobile && styles.inset],
        }).children(block(true)),
      );
    return Layout(h, {
      height: "fill",
      start: mobile
        ? undefined
        : [
            panels.files.collapsed ? null : files(),
            handle("files", "Resize file explorer"),
          ],
      content: LayoutContent(h, {
        role: "main",
        padding: 0,
        isScrollable: false,
      }).children(
        VisuallyHidden(h, { as: "h1" }).children("Code editor"),
        VStack(h, { height: "100%" }).children(
          VStack(h, {
            xstyle: [fill, styles.editor, !mobile && styles.inset],
          }).children(block(false)),
          handle("terminal", "Resize terminal"),
          panels.terminal.collapsed ? null : terminal(),
        ),
      ),
      end: mobile
        ? undefined
        : [
            handle("properties", "Resize properties panel"),
            panels.properties.collapsed ? null : properties(),
          ],
    });
  },
});
