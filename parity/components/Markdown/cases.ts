import type { MarkdownProps } from "#astryx-effect/Markdown.ts";
import type { Case, Node } from "#parity/cases.ts";

type Props = Pick<
  MarkdownProps<never>,
  | "display"
  | "density"
  | "headingLevelStart"
  | "citationStyle"
  | "contentWidth"
  | "contentAlign"
> & {
  readonly children: string;
  readonly sources?:
    | Readonly<
        Record<
          string,
          {
            readonly title?: string;
            readonly url?: string;
            readonly src?: string;
          }
        >
      >
    | undefined;
  /** The source holds a fence, the only block of its document. */
  readonly hasSpanCode?: boolean | undefined;
};

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Markdown: {
      readonly props: Props;
      readonly children: readonly [];
    };
  }
}

const markdown = (
  children: string,
  props: Omit<Props, "children"> = {},
): Node => ({
  component: "Markdown",
  props: { children, ...props },
  children: [],
});

const PROSE = `# canvas-editor

A small, embeddable vector canvas. **Draw** shapes, _group_ them, ~~drop~~ keep
them, and serialise with \`toJSON()\` — see [the guide](/guide) or
[the site](https://example.com).

> Every edit is a command, so undo is free.
>
> - Even here

---

After the rule.`;

const HEADINGS = [1, 2, 3, 4, 5, 6]
  .map((level) => `${"#".repeat(level)} Heading ${String(level)}\n\nText.`)
  .join("\n\n");

const LISTS = `- One with enough words in it to wrap onto a second line in a narrow box
- Two
  - Nested
    - Deeper
      - Deepest

9. Nine
10. Ten
    1. Lettered
       1. Roman

1. Loose

   with a second paragraph
2. Then **bold**`;

const TASKS = `- [x] Draw shapes
- [ ] Group them with a label long enough to wrap onto a second line`;

const MIXED_TASKS = `- [x] A task
- Not a task
- [ ] A task

  with more`;

const TABLE = `| Package | What it does | Size |
| :------ | :----------: | ---: |
| \`canvas-editor\` | Draws, groups and serialises vector shapes | 12 kB |
| \`canvas-react\` | Hooks | 3 kB |`;

const PLAIN_TABLE = `| Name | Value |
| --- | --- |
| One | 1 |`;

const SOURCES = {
  guide: { title: "The canvas guide", url: "https://example.com/guide" },
  notes: { title: "Release notes with a title too long to fit" },
};
const CITED =
  "Shapes are commands [guide], and undo is free 【notes】 [guide] [x].";

const WIDE = 560;

export const cases: readonly Case[] = [
  { id: "markdown-prose", width: WIDE, node: markdown(PROSE) },
  {
    id: "markdown-prose-compact",
    width: WIDE,
    node: markdown(PROSE, { density: "compact" }),
  },
  { id: "markdown-headings", width: WIDE, node: markdown(HEADINGS) },
  {
    id: "markdown-headings-compact",
    width: WIDE,
    node: markdown(HEADINGS, { density: "compact" }),
  },
  {
    id: "markdown-headings-start-3",
    width: WIDE,
    node: markdown(HEADINGS, { headingLevelStart: 3 }),
  },
  { id: "markdown-lists", width: 320, node: markdown(LISTS) },
  {
    id: "markdown-lists-compact",
    width: 320,
    node: markdown(LISTS, { density: "compact" }),
  },
  { id: "markdown-tasks", width: 320, node: markdown(TASKS) },
  { id: "markdown-mixed-tasks", width: 320, node: markdown(MIXED_TASKS) },
  { id: "markdown-table", width: WIDE, node: markdown(TABLE) },
  { id: "markdown-table-narrow", width: 240, node: markdown(TABLE) },
  {
    id: "markdown-table-compact",
    width: WIDE,
    node: markdown(`Before.\n\n${PLAIN_TABLE}\n\nAfter.`, {
      density: "compact",
    }),
  },
  {
    id: "markdown-code",
    width: WIDE,
    node: markdown("```ts\nconst shapes = draw(canvas);\n```", {
      hasSpanCode: true,
    }),
  },
  {
    id: "markdown-code-spacing",
    width: WIDE,
    node: markdown("Before.\n\n```\nplain\n```\n\nAfter."),
  },
  {
    id: "markdown-code-spacing-compact",
    width: WIDE,
    node: markdown("Before.\n\n```\nplain\n```\n\nAfter.", {
      density: "compact",
    }),
  },
  {
    id: "markdown-citations",
    width: WIDE,
    node: markdown(CITED, { sources: SOURCES }),
  },
  {
    id: "markdown-citations-number",
    width: WIDE,
    node: markdown(CITED, { sources: SOURCES, citationStyle: "number" }),
  },
  {
    id: "markdown-content-center",
    width: 900,
    node: markdown(`${PROSE}\n\n${LISTS}\n\n${PLAIN_TABLE}`, {
      contentAlign: "center",
    }),
  },
  {
    id: "markdown-content-width",
    width: WIDE,
    node: markdown(`${PROSE}\n\n${PLAIN_TABLE}`, { contentWidth: 300 }),
  },
  {
    id: "markdown-inline",
    width: WIDE,
    node: markdown("**Bold**, `code` and [a link](/x)", { display: "inline" }),
  },
  {
    id: "markdown-right-to-left",
    width: 320,
    node: markdown(
      `# שלום עולם\n\nפסקה בעברית.\n\n- פריט\n\n> ציטוט\n\n${PLAIN_TABLE}`,
    ),
  },
];
