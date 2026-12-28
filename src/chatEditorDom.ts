/**
 * Reads and writes a chat draft in the editor's element, and finds a place in
 * it. A browser edits the element freely and an Android keyboard can put a line
 * in a `<div>`, so what is read is any such tree; what is written is flat.
 */

import {
  type ChatDraft,
  type ChatDraftRange,
  type ChatDraftSegment,
  draftLength,
  fromSegments,
  textSegment,
} from "./chatDraft.ts";
import type { ChatToken } from "./chatToken.ts";
import type { Glyph, GlyphNode } from "./glyph.ts";

export const TOKEN_ATTRIBUTE = "data-chat-token";

/** The classes and the glyph a token's chip is built with. */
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

const drawChip = (
  document: Document,
  { id, label, variant = "neutral" }: ChatToken,
  look: ChipLook,
) => {
  const chip = spanOf(document, look.chip);
  chip.setAttribute(TOKEN_ATTRIBUTE, id);
  chip.contentEditable = "false";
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

type Piece =
  | { readonly _tag: "Text"; readonly node: Text }
  | { readonly _tag: "Token"; readonly node: HTMLElement; readonly id: string }
  | { readonly _tag: "Break"; readonly node: Element }
  | { readonly _tag: "Block"; readonly node: Element };

const BLOCKS = new Set(["DIV", "P"]);

const lengthOf = (piece: Piece) =>
  piece._tag === "Text" ? piece.node.data.length : 1;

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
        if (!holdsLine) pieces.push({ _tag: "Break", node });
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
    (last?._tag === "Text" && last.node.data.endsWith("\n"))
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
          ? piece.node.data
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

/** Makes the element hold `draft`, keeping the chips it already has. */
export const writeDraft = (
  root: HTMLElement,
  draft: ChatDraft,
  lookOf: (token: ChatToken) => ChipLook,
) => {
  const { ownerDocument: document } = root;
  const chips = new Map(
    piecesOf(root).flatMap((piece) =>
      piece._tag === "Token" ? [[piece.id, piece.node]] : [],
    ),
  );
  const nodes: Node[] = draft.segments.map((segment) =>
    segment._tag === "Text"
      ? document.createTextNode(segment.text)
      : (chips.get(segment.token.id) ??
        drawChip(document, segment.token, lookOf(segment.token))),
  );
  const last = draft.segments.at(-1);
  if (last?._tag === "Text" && last.text.endsWith("\n"))
    nodes.push(document.createElement("br"));
  root.replaceChildren(...nodes);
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

/** The offset of a DOM place in the element's draft. */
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
      return offset + nodeOffset;
    if (piece._tag === "Token" && piece.node.contains(node)) return offset + 1;
    if (place.comparePoint(...endOf(piece)) > 0) break;
    offset += lengthOf(piece);
  }
  return offset;
};

/** The DOM place of an offset in the element's draft. */
export const placeOf = (
  root: HTMLElement,
  offset: number,
): readonly [Node, number] => {
  const pieces = piecesOf(root);
  let rest = offset;
  let place: readonly [Node, number] = [root, 0];
  for (const piece of pieces) {
    if (piece._tag === "Text" && rest <= piece.node.data.length)
      return [piece.node, rest];
    if (rest === 0) return place;
    rest -= lengthOf(piece);
    place = endOf(piece);
  }
  return place;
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

/** The viewport box of the character at an offset. */
export const rectAt = (root: HTMLElement, offset: number): DOMRect => {
  const [node, at] = placeOf(root, offset);
  const range = root.ownerDocument.createRange();
  range.setStart(node, at);
  if (node instanceof Text && at < node.data.length) range.setEnd(node, at + 1);
  const [first] = range.getClientRects();
  return first ?? root.getBoundingClientRect();
};
