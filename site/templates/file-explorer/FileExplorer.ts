// Copyright (c) Meta Platforms, Inc. and affiliates.
// File tree from Astryx 0.7.35 templates/pages/file-explorer/page.tsx.
import { stackItem } from "@astryxdesign/core/Stack/stackItem.stylex";
import * as stylex from "@stylexjs/stylex";
import { Avatar } from "astryx-effect/Avatar.ts";
import { svg } from "astryx-effect/glyph.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { IconButton } from "astryx-effect/IconButton.ts";
import { Layout, LayoutContent } from "astryx-effect/Layout.ts";
import { List } from "astryx-effect/List.ts";
import { MetadataList } from "astryx-effect/MetadataList.ts";
import { Section } from "astryx-effect/Section.ts";
import { SegmentedControl } from "astryx-effect/SegmentedControl.ts";
import { Text } from "astryx-effect/Text.ts";
import { showToast, ToastProvider } from "astryx-effect/Toast.ts";
import { Toolbar } from "astryx-effect/Toolbar.ts";
import { VisuallyHidden } from "astryx-effect/VisuallyHidden.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import {
  ChevronLeft,
  ChevronRight,
  Columns3,
  Ellipsis,
  File,
  Folder,
  Grid2x2,
  List as ListSvg,
  Search,
  Share,
  SlidersHorizontal,
  Table,
  Tag,
} from "lucide-static";
interface FileSystemItem {
  id: string;
  name: string;
  type: "file" | "folder";
  children?: FileSystemItem[];
}

const FILESYSTEM: FileSystemItem[] = [
  {
    id: "applications",
    name: "Applications",
    type: "folder",
    children: [
      {
        id: "chrome-apps",
        name: "Chrome Apps",
        type: "folder",
        children: [
          { id: "component-lab", name: "Component Lab.app", type: "file" },
          { id: "google-chat", name: "Google Chat.app", type: "file" },
          { id: "workchat", name: "Workchat.app", type: "file" },
        ],
      },
      { id: "figma", name: "Figma.app", type: "file" },
      { id: "safari", name: "Safari.app", type: "file" },
      { id: "slack", name: "Slack.app", type: "file" },
      { id: "terminal", name: "Terminal.app", type: "file" },
      { id: "vscode", name: "Visual Studio Code.app", type: "file" },
      { id: "xcode", name: "Xcode.app", type: "file" },
    ],
  },
  { id: "debug-log", name: "debug-storybook.log", type: "file" },
  {
    id: "desktop",
    name: "Desktop",
    type: "folder",
    children: [
      { id: "screenshot1", name: "Screenshot 2026-03-28.png", type: "file" },
      { id: "notes-txt", name: "meeting-notes.txt", type: "file" },
      {
        id: "projects",
        name: "Projects",
        type: "folder",
        children: [
          { id: "readme-proj", name: "README.md", type: "file" },
          {
            id: "src-folder",
            name: "src",
            type: "folder",
            children: [
              { id: "index-ts", name: "index.ts", type: "file" },
              { id: "app-tsx", name: "App.tsx", type: "file" },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "documents",
    name: "Documents",
    type: "folder",
    children: [
      { id: "design-spec", name: "design-spec.pdf", type: "file" },
      { id: "resume", name: "resume.docx", type: "file" },
      {
        id: "work",
        name: "Work",
        type: "folder",
        children: [
          { id: "q1-report", name: "Q1-report.xlsx", type: "file" },
          { id: "presentation", name: "team-presentation.pptx", type: "file" },
        ],
      },
    ],
  },
  {
    id: "downloads",
    name: "Downloads",
    type: "folder",
    children: [
      { id: "archive", name: "archive.zip", type: "file" },
      { id: "installer", name: "installer.dmg", type: "file" },
      { id: "photo", name: "photo-2026.jpg", type: "file" },
    ],
  },
  { id: "login-screenshot", name: "login-02-screenshot.png", type: "file" },
  {
    id: "movies",
    name: "Movies",
    type: "folder",
    children: [{ id: "recording", name: "screen-recording.mov", type: "file" }],
  },
  {
    id: "music",
    name: "Music",
    type: "folder",
    children: [{ id: "playlist", name: "favorites.m3u", type: "file" }],
  },
  {
    id: "node-modules",
    name: "node_modules",
    type: "folder",
    children: [
      {
        id: "react",
        name: "react",
        type: "folder",
        children: [{ id: "react-index", name: "index.js", type: "file" }],
      },
      {
        id: "react-dom",
        name: "react-dom",
        type: "folder",
        children: [{ id: "react-dom-index", name: "index.js", type: "file" }],
      },
    ],
  },
  {
    id: "pictures",
    name: "Pictures",
    type: "folder",
    children: [
      {
        id: "vacation",
        name: "vacation-2026",
        type: "folder",
        children: [
          { id: "img1", name: "IMG_0001.jpg", type: "file" },
          { id: "img2", name: "IMG_0002.jpg", type: "file" },
          { id: "img3", name: "IMG_0003.jpg", type: "file" },
        ],
      },
      {
        id: "screenshots-folder",
        name: "Screenshots",
        type: "folder",
        children: [
          { id: "ss1", name: "Screen Shot 1.png", type: "file" },
          { id: "ss2", name: "Screen Shot 2.png", type: "file" },
        ],
      },
    ],
  },
  {
    id: "public",
    name: "Public",
    type: "folder",
    children: [
      { id: "drop-box", name: "Drop Box", type: "folder", children: [] },
    ],
  },
  {
    id: "astryx",
    name: "astryx",
    type: "folder",
    children: [
      { id: "astryx-readme", name: "README.md", type: "file" },
      { id: "astryx-pkg", name: "package.json", type: "file" },
      {
        id: "astryx-packages",
        name: "packages",
        type: "folder",
        children: [
          {
            id: "astryx-core",
            name: "core",
            type: "folder",
            children: [
              {
                id: "core-src",
                name: "src",
                type: "folder",
                children: [
                  { id: "button-tsx", name: "Button.tsx", type: "file" },
                  { id: "card-tsx", name: "Card.tsx", type: "file" },
                  { id: "text-tsx", name: "Text.tsx", type: "file" },
                ],
              },
            ],
          },
          {
            id: "astryx-cli",
            name: "cli",
            type: "folder",
            children: [{ id: "cli-index", name: "index.ts", type: "file" }],
          },
        ],
      },
      {
        id: "astryx-apps",
        name: "apps",
        type: "folder",
        children: [
          {
            id: "storybook",
            name: "storybook",
            type: "folder",
            children: [
              {
                id: "sb-config",
                name: ".storybook",
                type: "folder",
                children: [],
              },
            ],
          },
          {
            id: "sandbox-app",
            name: "sandbox",
            type: "folder",
            children: [
              {
                id: "sandbox-src",
                name: "src",
                type: "folder",
                children: [],
              },
            ],
          },
        ],
      },
    ],
  },
];
const actions = [
  ["Group", svg(SlidersHorizontal), "grouping options would open"],
  ["Share", svg(Share), "sharing would start"],
  ["Tags", svg(Tag), "tags for the selection would open"],
  ["More", svg(Ellipsis), "more actions would open"],
  ["Search", svg(Search), "search in this folder would open"],
] as const;
const modes = [
  ["Grid", svg(Grid2x2)],
  ["List", svg(ListSvg)],
  ["Column", svg(Columns3)],
  ["Gallery", svg(Table)],
] as const;
const back = svg(ChevronLeft);
const forward = svg(ChevronRight);
const folder = svg(Folder);
const file = svg(File);
const styles = stylex.create({
  mirror: { transform: { default: null, ':is([dir="rtl"] *)': "scaleX(-1)" } },
  page: { height: "100dvh", maxHeight: "100%" },
  detail: { flexShrink: 0, flexBasis: 320 },
});
const Message = UiSchema.TaggedEnum({
  Navigate: { path: Schema.Array(Schema.String) },
  Demo: { id: Schema.String, body: Schema.String },
});
export const FileExplorer = Html.component({
  name: "FileExplorer",
  model: Schema.Struct({ path: Schema.Array(Schema.String) }),
  message: Message,
}).make({
  init: () => ({ path: ["applications", "chrome-apps", "component-lab"] }),
  update: {
    Navigate: ($, { path }) => $.evolve({ path: () => path }),
    Demo: ($, { id, body }) =>
      $.send(
        ToastProvider,
        showToast({ uniqueID: id, body: `Demo: ${body} here` }),
      ),
  },
  view: (h, { path }) => {
    const columns = [{ name: "Home", items: FILESYSTEM }];
    let current = "Home";
    let selectedFile: string | undefined;
    for (const id of path) {
      const item = columns.at(-1)?.items.find((entry) => entry.id === id);
      if (!item) break;
      if (item.type === "file") {
        selectedFile = item.name;
        break;
      }
      current = item.name;
      if (!item.children?.length) break;
      columns.push({ name: current, items: item.children });
    }
    const panes = columns.map(({ name, items }, i) =>
      VStack(h, {
        isScrollable: true,
        xstyle: stackItem({ size: "static" }),
      })
        .attr("role", "group")
        .attr("aria-label", name)
        .children(
          Section(
            h,
            {
              width: 240,
              height: "100%",
              padding: 2,
              variant: "transparent",
              dividers:
                i < columns.length - 1 || selectedFile ? ["end"] : undefined,
            },
            List(
              h,
              { density: "compact", hasDividers: false },
              items.map((item) => ({
                label: item.name,
                isSelected: item.id === path[i],
                startContent: Icon(h, {
                  icon: item.type === "folder" ? folder : file,
                  color: item.type === "folder" ? "accent" : "secondary",
                  size: "sm",
                }),
                endContent: item.children?.length
                  ? Icon(h, {
                      icon: forward,
                      xstyle: styles.mirror,
                      size: "xsm",
                      color: "secondary",
                    })
                  : undefined,
                onPress: Message.Navigate({
                  path: [...path.slice(0, i), item.id],
                }),
              })),
            ),
          ),
        ),
    );
    const details = (selectedFile: string) => {
      const kind = `${selectedFile.slice(selectedFile.lastIndexOf(".") + 1).toUpperCase()} Document`;
      return VStack(h, {
        isScrollable: true,
        xstyle: [stackItem({ size: "fill" }), styles.detail],
      })
        .attr("role", "group")
        .attr("aria-label", selectedFile)
        .children(
          Section(
            h,
            { padding: 6, variant: "transparent" },
            VStack(h, { gap: 4, hAlign: "center" }).children(
              Avatar(h, { name: selectedFile, size: 96 }),
              VStack(h, { gap: 1, hAlign: "center" }).children(
                Text(h, { type: "label" }).children(selectedFile),
                Text(h, { type: "supporting" }).children(kind),
              ),
              MetadataList(h, { title: "Information" }, [
                {
                  label: "Created",
                  children: "March 28, 2026 at 2:15 PM",
                },
                { label: "Modified", children: "Yesterday, 10:27 PM" },
                { label: "Kind", children: kind },
              ]),
            ),
          ),
        );
    };
    return Layout(h, {
      height: "fill",
      xstyle: styles.page,
      header: Toolbar(h, {
        key: "files",
        label: "File Explorer",
        size: "sm",
        dividers: ["bottom"],
        props: {
          items: [
            { value: "back", disabled: path.length === 0 },
            { value: "forward", disabled: true },
            ...actions.map(([value]) => ({ value })),
          ],
        },
        startContent: (t) => [
          IconButton(h, {
            label: "Go back",
            variant: "ghost",
            size: "sm",
            icon: Icon(h, { icon: back, xstyle: styles.mirror, size: "sm" }),
            element: t.button({
              value: "back",
              element: h.button.on(
                "click",
                Message.Navigate({ path: path.slice(0, -1) }),
              ),
            }),
          }),
          IconButton(h, {
            label: "Go forward",
            variant: "ghost",
            size: "sm",
            icon: Icon(h, { icon: forward, xstyle: styles.mirror, size: "sm" }),
            element: t.button({ value: "forward", element: h.button }),
          }),
          Text(h, { type: "label" }).children(current),
        ],
        centerContent: () =>
          SegmentedControl(
            h,
            {
              key: "view",
              label: "View mode",
              props: { value: "column" },
              onEmit: {
                Picked: ({ value }) =>
                  Message.Demo({
                    id: `view-${value}`,
                    body: `the ${value} view would show`,
                  }),
              },
            },
            modes.map(([label, icon]) => ({
              label,
              value: label.toLowerCase(),
              isLabelHidden: true,
              icon: Icon(h, { icon, size: "sm" }),
            })),
          ),
        endContent: (t) =>
          actions.map(([label, icon, body]) =>
            IconButton(h, {
              label,
              variant: "ghost",
              size: "sm",
              icon: Icon(h, { icon, size: "sm" }),
              element: t.button({
                value: label,
                element: h.button.on(
                  "click",
                  Message.Demo({ id: label, body }),
                ),
              }),
            }),
          ),
      }),
      content: LayoutContent(h, {
        role: "main",
        padding: 0,
        isScrollable: false,
      }).children(
        VisuallyHidden(h, { as: "h1" }).children("Files"),
        HStack(h, { height: "100%", isScrollable: true }).children(
          panes,
          selectedFile ? details(selectedFile) : null,
        ),
      ),
    });
  },
});
