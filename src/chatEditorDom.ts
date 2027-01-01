/**
 * Reads and writes a chat draft in the editor's element, and finds a place in
 * it. A browser edits the element freely, so what is read is any tree, a line in
 * a `<div>` of its own too; what is written is flat.
 */

import {
  type ChatDraft,
  type ChatDraftRange,
  type ChatDraftSegment,
  draftLength,
  fromSegments,
  isSameSegment,
  textSegment,
} from "./chatDraft.ts";
import type { ChatToken } from "./chatToken.ts";
import type { Glyph, GlyphNode } from "./glyph.ts";

export const TOKEN_ATTRIBUTE = "data-chat-token";

export interface ChipLook {
  readonly chip: string;
  readonly badge: string;
  readonly icon: string;
  readonly label: string;
  readonly glyph: Glyph | undefined;
}

const SVG = "http://www.w3.org/2000/svg";

const drawGlyphNode = (
  document: Document,
  [tag, attrs, children = []]: GlyphNode,
): SVGElement => {
  const element = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attrs))
    element.setAttribute(name, value);
  element.append(...children.map((child) => drawGlyphNode(document, child)));
  return element;
};

const spanOf = (document: Document, className: string) => {
  const span = document.createElement("span");
  span.className = className;
  return span;
};

type TokenSegment = Extract<ChatDraftSegment, { readonly _tag: "Token" }>;

export interface ChipOptions {
  readonly lookOf: (token: ChatToken) => ChipLook;
  readonly isOpenable: (segment: TokenSegment) => boolean;
  /** What a chip's `id` starts with. */
  readonly idPrefix: string;
}

/** What each chip was drawn from. */
const drawn = new WeakMap<Element, TokenSegment>();

const drawChip = (
  document: Document,
  segment: TokenSegment,
  { lookOf, isOpenable, idPrefix }: ChipOptions,
) => {
  const { id, label, variant = "neutral" } = segment.token;
  const look = lookOf(segment.token);
  const chip = spanOf(document, look.chip);
  chip.id = idPrefix + id;
  chip.setAttribute(TOKEN_ATTRIBUTE, id);
  chip.contentEditable = "false";
  if (isOpenable(segment)) {
    chip.setAttribute("role", "button");
    chip.setAttribute("aria-haspopup", "dialog");
    chip.setAttribute("aria-label", `${label}, Alt+Down Arrow opens it`);
    chip.setAttribute("aria-keyshortcuts", "Alt+ArrowDown");
  }
  drawn.set(chip, segment);
  const badge = spanOf(document, look.badge);
  badge.title = label;
  badge.dataset.variant = variant;
  if (look.glyph !== undefined) {
    const icon = spanOf(document, look.icon);
    icon.setAttribute("aria-hidden", "true");
    const { attrs, nodes } = look.glyph;
    icon.append(
      drawGlyphNode(document, [
        "svg",
        { ...attrs, width: "1em", height: "1em" },
        nodes,
      ]),
    );
    badge.append(icon);
  }
  const text = spanOf(document, look.label);
  text.textContent = label;
  badge.append(text);
  chip.append(badge);
  return chip;
};

/**
 * Chrome cannot type between a new line and a chip, so an empty text node there
 * holds this. It is no part of the draft.
 */
const LINE_START = "\uFEFF";

const textIn = (data: string) => data.replaceAll(LINE_START, "");

type Piece =
  | { readonly _tag: "Text"; readonly node: Text }
  | { readonly _tag: "Token"; readonly node: HTMLElement; readonly id: string }
  | { readonly _tag: "Break"; readonly node: Element }
  | { readonly _tag: "Block"; readonly node: Element };

const BLOCKS = new Set(["DIV", "P"]);

const lengthOf = (piece: Piece) =>
  piece._tag === "Text" ? textIn(piece.node.data).length : 1;

const isChip = (node: Node | null) =>
  node instanceof HTMLElement && node.hasAttribute(TOKEN_ATTRIBUTE);

/** The break Chrome puts before a chip when it empties the line there. */
const isPlaceholder = (node: Node) =>
  node instanceof HTMLBRElement && isChip(node.nextSibling);

/** The element's parts in order. A `Block` is the line a `<div>` starts. */
const piecesOf = (root: HTMLElement): readonly Piece[] => {
  const pieces: Piece[] = [];
  const visit = (parent: Element) => {
    for (const node of parent.childNodes) {
      if (node instanceof Text) {
        if (node.data !== "") pieces.push({ _tag: "Text", node });
        continue;
      }
      if (!(node instanceof HTMLElement)) continue;
      const id = node.getAttribute(TOKEN_ATTRIBUTE);
      if (id !== null) pieces.push({ _tag: "Token", node, id });
      else if (node.tagName === "BR") {
        const holdsLine = parent !== root && node.nextSibling === null;
        if (!holdsLine && !isPlaceholder(node))
          pieces.push({ _tag: "Break", node });
      } else {
        if (BLOCKS.has(node.tagName) && pieces.length > 0)
          pieces.push({ _tag: "Block", node });
        visit(node);
      }
    }
  };
  visit(root);
  return pieces;
};

/**
 * Whether the element ends in a line break that only holds its last line open,
 * as a browser needs one after a new line.
 */
const hasFiller = (pieces: readonly Piece[]) => {
  const last = pieces.at(-1);
  return (
    last?._tag === "Break" ||
    (last?._tag === "Text" && textIn(last.node.data).endsWith("\n"))
  );
};

/** The draft in the element. A chip `segmentOf` does not know is dropped. */
export const readDraft = (
  root: HTMLElement,
  segmentOf: (id: string) => ChatDraftSegment | undefined,
): ChatDraft => {
  const pieces = piecesOf(root);
  const segments = pieces.map(
    (piece) =>
      (piece._tag === "Token" ? segmentOf(piece.id) : undefined) ??
      textSegment(
        piece._tag === "Text"
          ? textIn(piece.node.data)
          : piece._tag === "Token"
            ? ""
            : "\n",
      ),
  );
  const last = segments.at(-1);
  if (hasFiller(pieces) && last?._tag === "Text")
    segments[segments.length - 1] = textSegment(last.text.slice(0, -1));
  return fromSegments(segments);
};

/** Keeps the chips that are still right, so nothing in them is lost. */
export const writeDraft = (
  root: HTMLElement,
  draft: ChatDraft,
  options: ChipOptions,
) => {
  const { ownerDocument: document } = root;
  const chips = new Map(
    piecesOf(root).flatMap((piece) =>
      piece._tag === "Token" ? [[piece.id, piece.node]] : [],
    ),
  );
  const nodes: Node[] = draft.segments.flatMap((segment, index) => {
    if (segment._tag === "Text") return document.createTextNode(segment.text);
    const { id } = segment.token;
    const known = chips.get(id);
    chips.delete(id);
    const chip =
      known !== undefined && isSameSegment(segment, drawn.get(known))
        ? known
        : drawChip(document, segment, options);
    const before = draft.segments[index - 1];
    return before?._tag === "Text" && before.text.endsWith("\n")
      ? [document.createTextNode(LINE_START), chip]
      : chip;
  });
  const last = draft.segments.at(-1);
  if (last?._tag === "Text" && last.text.endsWith("\n"))
    nodes.push(document.createElement("br"));
  root.replaceChildren(...nodes);
};

/** Draws the chips again whose token is not what `segmentOf` gives for it. */
export const redrawChips = (
  root: HTMLElement,
  segmentOf: (id: string) => ChatDraftSegment | undefined,
  options: ChipOptions,
) => {
  for (const piece of piecesOf(root)) {
    if (piece._tag !== "Token") continue;
    const segment = segmentOf(piece.id);
    if (
      segment?._tag === "Token" &&
      !isSameSegment(segment, drawn.get(piece.node))
    )
      piece.node.replaceWith(drawChip(root.ownerDocument, segment, options));
  }
};

const indexOf = (node: Node) =>
  [...(node.parentNode?.childNodes ?? [])].indexOf(node as ChildNode);

const endOf = (piece: Piece): readonly [Node, number] => {
  const { node, _tag } = piece;
  if (_tag === "Text") return [node, node.data.length];
  return _tag === "Block" || node.parentNode === null
    ? [node, 0]
    : [node.parentNode, indexOf(node) + 1];
};

export const offsetOf = (
  root: HTMLElement,
  node: Node,
  nodeOffset: number,
): number => {
  const place = root.ownerDocument.createRange();
  place.setStart(node, nodeOffset);
  let offset = 0;
  for (const piece of piecesOf(root)) {
    if (piece.node === node && piece._tag === "Text")
      return offset + textIn(piece.node.data.slice(0, nodeOffset)).length;
    if (piece._tag === "Token" && piece.node.contains(node)) return offset + 1;
    if (place.comparePoint(...endOf(piece)) > 0) break;
    offset += lengthOf(piece);
  }
  return offset;
};

/** The place in a text node after `count` of its characters. */
const nodeOffsetOf = ({ data }: Text, count: number) => {
  let rest = count;
  let at = 0;
  while (at < data.length && (rest > 0 || data[at] === LINE_START)) {
    if (data[at] !== LINE_START) rest -= 1;
    at += 1;
  }
  return at;
};

const startsLine = (piece: Piece | undefined) =>
  piece?._tag === "Text" && piece.node.data.startsWith(LINE_START);

export const placeOf = (
  root: HTMLElement,
  offset: number,
): readonly [Node, number] => {
  const pieces = piecesOf(root);
  let rest = offset;
  let place: readonly [Node, number] = [root, 0];
  for (const [index, piece] of pieces.entries()) {
    const length = lengthOf(piece);
    const isAtNextLine = rest === length && startsLine(pieces[index + 1]);
    if (piece._tag === "Text" && rest <= length && !isAtNextLine)
      return [piece.node, nodeOffsetOf(piece.node, rest)];
    if (rest === 0) return place;
    rest -= length;
    place = endOf(piece);
  }
  return place;
};

/** Makes a line start before each chip that lost its own to an edit. */
export const openLineStarts = (root: HTMLElement): boolean => {
  const placeholders = [...root.childNodes].filter((node) =>
    isPlaceholder(node),
  );
  for (const node of placeholders) node.remove();
  const pieces = piecesOf(root);
  const closed = pieces.filter((piece, index) => {
    const before = pieces[index - 1];
    return (
      piece._tag === "Token" &&
      before?._tag === "Text" &&
      before.node.data.endsWith("\n")
    );
  });
  for (const { node } of closed)
    node.parentNode?.insertBefore(
      root.ownerDocument.createTextNode(LINE_START),
      node,
    );
  return closed.length + placeholders.length > 0;
};

/**
 * The side of a chip's empty line start the caret is on, whose two sides are one
 * place in the draft.
 */
export const lineStartSide = (
  root: HTMLElement,
): "before" | "after" | undefined => {
  const selection = root.ownerDocument.getSelection();
  const node = selection?.focusNode;
  if (selection?.isCollapsed !== true || !(node instanceof Text))
    return undefined;
  const { focusOffset: at } = selection;
  if (textIn(node.data.slice(0, at)) === "") {
    if (node.data[at] === LINE_START) return "before";
    if (at > 0) return "after";
  }
  const { nextSibling: next } = node;
  return at === node.data.length &&
    next instanceof Text &&
    next.data.startsWith(LINE_START)
    ? "before"
    : undefined;
};

/** The offset under a point of the viewport. */
export const offsetAt = (
  root: HTMLElement,
  x: number,
  y: number,
): number | undefined => {
  const { ownerDocument: page } = root;
  const place =
    "caretPositionFromPoint" in page
      ? page.caretPositionFromPoint(x, y)
      : undefined;
  if (place && root.contains(place.offsetNode))
    return offsetOf(root, place.offsetNode, place.offset);
  // Safari before 26.2 has only this one.
  // oxlint-disable-next-line typescript/no-deprecated -- the fallback
  const range = page.caretRangeFromPoint?.(x, y);
  return range && root.contains(range.startContainer)
    ? offsetOf(root, range.startContainer, range.startOffset)
    : undefined;
};

/** The selection in the element, or `undefined` when it is elsewhere. */
export const readSelection = (
  root: HTMLElement,
  draft: ChatDraft,
): ChatDraftRange | undefined => {
  const selection = root.ownerDocument.getSelection();
  if (selection === null || selection.rangeCount === 0) return undefined;
  const range = selection.getRangeAt(0);
  if (
    !root.contains(range.startContainer) ||
    !root.contains(range.endContainer)
  )
    return undefined;
  const length = draftLength(draft);
  const start = offsetOf(root, range.startContainer, range.startOffset);
  return {
    start: Math.min(length, start),
    end: Math.min(
      length,
      range.collapsed
        ? start
        : offsetOf(root, range.endContainer, range.endOffset),
    ),
  };
};

export const writeSelection = (
  root: HTMLElement,
  { start, end }: ChatDraftRange,
) => {
  const [anchor, anchorOffset] = placeOf(root, start);
  const [focus, focusOffset] = placeOf(root, end);
  root.ownerDocument
    .getSelection()
    ?.setBaseAndExtent(anchor, anchorOffset, focus, focusOffset);
};

/** The character's viewport box, or the editor's when it has none. */
export const rectAt = (root: HTMLElement, offset: number): DOMRect => {
  const [node, at] = placeOf(root, offset);
  const { lastChild } = root;
  const emptyLastLine =
    offset > 0 && lastChild instanceof HTMLBRElement ? lastChild : null;
  const isAtEnd = node instanceof Text && at === node.data.length;
  // Safari and Firefox put a range on the empty last line on the line above.
  if (isAtEnd && emptyLastLine !== null && node.nextSibling === emptyLastLine)
    return emptyLastLine.getBoundingClientRect();
  const range = root.ownerDocument.createRange();
  range.setStart(node, at);
  if (node instanceof Text && !isAtEnd) range.setEnd(node, at + 1);
  return (
    range.getClientRects()[0] ?? (emptyLastLine ?? root).getBoundingClientRect()
  );
};

/** Styled by `::highlight()` in `ChatComposerInput`. */
const INTERIM_HIGHLIGHT = "astryx-chat-interim";

/** Marks the words dictation may still change, without a node for them. */
export const markInterim = (
  root: HTMLElement,
  range: ChatDraftRange | undefined,
) => {
  if (!("highlights" in CSS)) return;
  if (range === undefined) {
    CSS.highlights.delete(INTERIM_HIGHLIGHT);
    return;
  }
  const marked = root.ownerDocument.createRange();
  marked.setStart(...placeOf(root, range.start));
  marked.setEnd(...placeOf(root, range.end));
  CSS.highlights.set(INTERIM_HIGHLIGHT, new Highlight(marked));
};
