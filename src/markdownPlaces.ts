// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * What a node of an Effect UI Markdown document draws by its place in the
 * document, which the kit's views are not told: the margins of a first or
 * last block, a list's depth, a heading's id, a column's width.
 */

import type * as KitMarkdown from "effect/ui/html/Markdown";

import { cutTextDirection } from "./textDirection.ts";

type Inlines = readonly KitMarkdown.Inline[];
type Blocks = readonly KitMarkdown.Block[];

const nodeText = (node: KitMarkdown.Inline): string => {
  switch (node._tag) {
    case "Text":
    case "InlineCode": {
      return node.value;
    }
    case "HardBreak": {
      return " ";
    }
    case "Image": {
      return node.alt;
    }
    case "Emphasis":
    case "Strong":
    case "Strikethrough":
    case "Link":
    case "InlineIsland": {
      return inlineText(node.content);
    }
  }
};

/** The text of inline nodes. */
export const inlineText = (nodes: Inlines): string =>
  nodes.map(nodeText).join("");

const directionText = (nodes: Inlines): string =>
  inlineText(nodes.filter(({ _tag }) => _tag !== "Image"));

/** A block's prose; a code block and a table read on their own terms. */
const blockText = (block: KitMarkdown.Block): string => {
  switch (block._tag) {
    case "Heading":
    case "Paragraph": {
      return directionText(block.content);
    }
    case "List": {
      return block.items.map((item) => proseText(item.blocks)).join("");
    }
    case "Blockquote":
    case "Island": {
      return proseText(block.blocks);
    }
    case "CodeBlock":
    case "Table":
    case "ThematicBreak": {
      return "";
    }
  }
};

const proseText = (blocks: Blocks): string => blocks.map(blockText).join("");

/** The direction of the text's first letter, as `dir="auto"` reads it. */
const firstDirection = (text: string) =>
  cutTextDirection(/\p{Letter}/u.exec(text)?.[0]);

export const inlineDirection = (nodes: Inlines) =>
  firstDirection(directionText(nodes));

export const blocksDirection = (blocks: Blocks) =>
  firstDirection(proseText(blocks));

const inlineLength = (nodes: Inlines): number => {
  let length = 0;
  for (const node of nodes) {
    if (node._tag === "Text" || node._tag === "InlineCode")
      length += node.value.length;
    else if ("content" in node) length += inlineLength(node.content);
  }
  return length;
};

// Copied from Astryx 0.7.35 `Markdown/Markdown.tsx`: `computeTableColumnMinWidths`.
const COLUMN_MIN_CH = 4;
const COLUMN_MAX_CH = 24;
const COLUMN_TARGET_LINES = 2;
const HEADER_ONE_LINE_MAX_CH = 20;

const columnWidths = (table: KitMarkdown.Table): readonly number[] =>
  table.headerRow.cells.map((cell, column) => {
    const header = inlineText(cell.content).length;
    const longest = Math.max(
      header,
      ...table.bodyRows.map(
        (row) => inlineText(row.cells[column]?.content ?? []).length,
      ),
    );
    return Math.min(
      COLUMN_MAX_CH,
      Math.max(
        COLUMN_MIN_CH,
        Math.ceil(longest / COLUMN_TARGET_LINES),
        Math.min(header, HEADER_ONE_LINE_MAX_CH),
      ),
    );
  });

// Copied from Astryx 0.7.35 `Markdown/parser.ts`.
const slugify = (value: string): string =>
  value
    .trim()
    .toLowerCase()
    .replaceAll(/['"]/gu, "")
    .replaceAll(/[^a-z0-9]+/gu, "-")
    .replaceAll(/^-+|-+$/gu, "");

interface Edges {
  readonly isFirst: boolean;
  readonly isLast: boolean;
}

export interface ListItemPlace {
  readonly list: KitMarkdown.List;
  /** How many lists hold the item's list. */
  readonly depth: number;
}

export interface MarkdownPlaces {
  /** Whether a block is the first or the last of the blocks beside it. */
  readonly edges: ReadonlyMap<KitMarkdown.Block, Edges>;
  /** The top-level headings' ids. */
  readonly headingIds: ReadonlyMap<KitMarkdown.Heading, string>;
  readonly items: ReadonlyMap<KitMarkdown.ListItem, ListItemPlace>;
  /** Paragraphs drawn as their content alone, in the row that holds them. */
  readonly bare: ReadonlySet<KitMarkdown.Paragraph>;
  /** Each header cell's width floor, in `ch`. */
  readonly columnWidths: ReadonlyMap<KitMarkdown.TableCell, number>;
  readonly codeInTables: ReadonlySet<KitMarkdown.Inline>;
  /** Text inside a link, where a citation's own link can't go. */
  readonly linked: ReadonlySet<KitMarkdown.Inline>;
  /** The characters of every `Text` and `InlineCode`, for the fade. */
  readonly length: number;
}

/** A list whose every item is a task of plain paragraphs. */
export const isTaskList = (list: KitMarkdown.List): boolean =>
  list.items.every(
    ({ checked, blocks }) =>
      checked._tag === "Some" &&
      blocks.every(({ _tag }) => _tag === "Paragraph"),
  );

/** Reads the places of a document's nodes. */
export const markdownPlaces = (
  document: KitMarkdown.Document,
): MarkdownPlaces => {
  const edges = new Map<KitMarkdown.Block, Edges>();
  const headingIds = new Map<KitMarkdown.Heading, string>();
  const items = new Map<KitMarkdown.ListItem, ListItemPlace>();
  const bare = new Set<KitMarkdown.Paragraph>();
  const widths = new Map<KitMarkdown.TableCell, number>();
  const codeInTables = new Set<KitMarkdown.Inline>();
  const linked = new Set<KitMarkdown.Inline>();
  let length = 0;

  const readInlines = (
    nodes: Inlines,
    place: { readonly inTable?: boolean; readonly inLink?: boolean } = {},
  ): void => {
    for (const node of nodes) {
      if (node._tag === "InlineCode" && place.inTable === true)
        codeInTables.add(node);
      if (node._tag === "Text" && place.inLink === true) linked.add(node);
      if ("content" in node)
        readInlines(
          node.content,
          node._tag === "Link" ? { ...place, inLink: true } : place,
        );
    }
  };
  const readContent: typeof readInlines = (nodes, place) => {
    length += inlineLength(nodes);
    readInlines(nodes, place);
  };
  const readBlocks = (blocks: Blocks, depth: number): void => {
    for (const [index, block] of blocks.entries()) {
      edges.set(block, {
        isFirst: index === 0,
        isLast: index === blocks.length - 1,
      });
      switch (block._tag) {
        case "Heading":
        case "Paragraph": {
          readContent(block.content);
          break;
        }
        case "List": {
          for (const item of block.items) {
            items.set(item, { list: block, depth });
            const [only] = item.blocks;
            if (item.blocks.length === 1 && only?._tag === "Paragraph")
              bare.add(only);
            readBlocks(item.blocks, depth + 1);
          }
          break;
        }
        case "Blockquote":
        case "Island": {
          readBlocks(block.blocks, depth);
          break;
        }
        case "Table": {
          for (const [column, width] of columnWidths(block).entries()) {
            const cell = block.headerRow.cells[column];
            if (cell !== undefined) widths.set(cell, width);
          }
          for (const row of [block.headerRow, ...block.bodyRows])
            for (const cell of row.cells)
              readContent(cell.content, { inTable: true });
          break;
        }
        case "CodeBlock":
        case "ThematicBreak": {
          break;
        }
      }
    }
  };
  readBlocks(document.blocks, 0);

  const slugs = new Map<string, number>();
  for (const block of document.blocks) {
    if (block._tag !== "Heading") continue;
    const slug = slugify(inlineText(block.content)) || "section";
    const count = slugs.get(slug) ?? 0;
    slugs.set(slug, count + 1);
    headingIds.set(block, count === 0 ? slug : `${slug}-${String(count)}`);
  }

  return {
    edges,
    headingIds,
    items,
    bare,
    columnWidths: widths,
    codeInTables,
    linked,
    length,
  };
};

/** Every block's inline content on one line, for the inline display. */
export const inlineContent = (blocks: Blocks): Inlines =>
  blocks.flatMap((block, index): Inlines => {
    const content = ((): Inlines => {
      switch (block._tag) {
        case "Heading":
        case "Paragraph": {
          return block.content;
        }
        case "CodeBlock": {
          return [{ _tag: "InlineCode", value: block.value }];
        }
        case "List": {
          return block.items.flatMap((item, at) => [
            ...(at === 0 ? [] : [{ _tag: "Text", value: " " } as const]),
            ...inlineContent(item.blocks),
          ]);
        }
        case "Blockquote":
        case "Island": {
          return inlineContent(block.blocks);
        }
        case "Table": {
          return [block.headerRow, ...block.bodyRows].flatMap(({ cells }) =>
            cells.flatMap((cell) => [
              ...cell.content,
              { _tag: "Text", value: " " } as const,
            ]),
          );
        }
        case "ThematicBreak": {
          return [];
        }
      }
    })();
    return index === 0 ? content : [{ _tag: "Text", value: " " }, ...content];
  });
