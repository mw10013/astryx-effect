import path from "node:path";

import { afterAll, assert, beforeAll, describe, it } from "@effect/vitest";
import stylex from "@stylexjs/unplugin";
import { type Browser, chromium } from "playwright";
import {
  build,
  type InlineConfig,
  type PluginOption,
  preview,
  type PreviewServer,
} from "vite";

declare global {
  interface Window {
    portNames: (isPhone: boolean) => readonly string[];
    problemsWith: (name: string) => Promise<readonly string[]>;
  }
}

const PAGES = 8;
const UNTHROTTLED_FRAMES = [
  "--disable-frame-rate-limit",
  "--disable-gpu-vsync",
];
const DESKTOP_SCENES = [
  "Typeahead",
  "Tokenizer",
  "Selector",
  "MultiSelector",
  "MultiSelector with search",
  "MultiSelector's search",
  "DateInput",
  "DateTimeInput",
  "DateRangeInput",
  "DateRangeInput, open",
  "TimeInput",
  "NumberInput",
  "TextInput",
  "TextArea",
  "Slider",
  "Slider with a range",
  "FileInput, input",
  "FileInput, dropzone",
  "CheckboxInput",
  "Switch",
  "SelectableCard",
  "CheckboxList",
  "RadioList",
  "SegmentedControl",
  "Button",
  "ListItem, none",
  "ListItem, disc",
  "ListItem, decimal",
  "Token",
  "Token, removable",
  "Thumbnail",
  "Banner",
  "EmptyState",
  "EmptyState, control in description",
  "Breadcrumbs",
  "CodeBlock",
  "Toast",
  "Layout",
  "MetadataList",
  "DialogHeader",
  "Lightbox",
  "Pagination",
  "TabList",
  "Toolbar",
  "TopNav",
  "TopNav, start",
  "TopNav, mobile bar",
  "TopNavHeading",
  "SideNavHeading",
  "SideNavItem",
  "SideNavSection",
  "SideNav",
  "SideNav without a collapse button",
  "SideNav, control in top content",
  "SideNav, topbar",
  "SideNav, drawer content",
  "AppShell",
  "AppShell, topNav function, desktop",
  "Table, sort",
  "Table, control in headerEnd",
  "Table, selection",
  "Calendar",
  "Typeahead in an InputGroup",
  "Tokenizer in an InputGroup",
  "Selector in an InputGroup",
  "MultiSelector in an InputGroup",
  "MultiSelector with search in an InputGroup",
  "DateInput in an InputGroup",
  "TimeInput in an InputGroup",
  "NumberInput in an InputGroup",
  "TextInput in an InputGroup",
];
const PHONE_SCENES = [
  "AppShell, topNav function, phone",
  "AppShell, phone drawer",
];
const VIEWPORTS = [
  {
    isPhone: false,
    scenes: DESKTOP_SCENES,
    viewport: { width: 1280, height: 800 },
  },
  {
    isPhone: true,
    scenes: PHONE_SCENES,
    viewport: { width: 500, height: 800 },
  },
];

describe("A port's control beside siblings that come and go", () => {
  let server: PreviewServer;
  let browser: Browser;

  beforeAll(async () => {
    // Built, not served from source: the kit's dev build takes twice as long.
    const config: InlineConfig = {
      configFile: false,
      root: path.join(import.meta.dirname, "focus-siblings-client"),
      logLevel: "silent",
      build: {
        outDir: path.join(
          import.meta.dirname,
          "../node_modules/.vite/focus-siblings",
        ),
        emptyOutDir: true,
      },
      preview: { port: 0, host: "127.0.0.1" },
      plugins: [stylex.vite({ classNamePrefix: "app" }) as PluginOption],
    };
    await build(config);
    server = await preview(config);
    browser = await chromium.launch({
      args: UNTHROTTLED_FRAMES,
    });
  }, 60_000);

  afterAll(async () => {
    await browser.close();
    await server.close();
  });

  it.each(VIEWPORTS)(
    "keeps focus, phone width: $isPhone",
    async ({ isPhone, scenes, viewport }) => {
      const open = async () => {
        const page = await browser.newPage({ viewport });
        await page.goto(server.resolvedUrls?.local[0] ?? "");
        await page.locator("#scene").waitFor();
        return page;
      };
      const first = await open();
      const names = await first.evaluate(
        (phone) => window.portNames(phone),
        isPhone,
      );
      assert.sameMembers([...names], scenes);
      const rest = Array.from(
        { length: Math.min(PAGES, names.length) - 1 },
        open,
      );
      const queue = names.values();
      const problems: Record<string, readonly string[]> = {};
      await Promise.all(
        [first, ...(await Promise.all(rest))].map(async (page) => {
          for (const name of queue) {
            const found = await page.evaluate(
              (port) => window.problemsWith(port),
              name,
            );
            if (found.length > 0) problems[name] = found;
          }
        }),
      );
      assert.deepStrictEqual(problems, {});
    },
    180_000,
  );
});
