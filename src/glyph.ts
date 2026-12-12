/**
 * An icon's `<svg>` as data, read from the `.svg` file its library ships,
 * so any icon library draws without a table of its own. A stroke set and a
 * fill set differ in the `<svg>`'s own attributes (Heroicons outline is
 * stroke 1.5, Tabler filled is fill), so a glyph keeps them.
 */

import * as Data from "effect/Data";
import * as Result from "effect/Result";
import type * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

/** One SVG element: Lucide's `IconNode` entry, with its children. */
export type GlyphNode = readonly [
  tag: string,
  attrs: Readonly<Record<string, string>>,
  children?: readonly GlyphNode[] | undefined,
];

/** An icon's `<svg>` as data: its own attributes (viewBox, paint) and children. */
export interface Glyph {
  readonly attrs: Readonly<Record<string, string>>;
  readonly nodes: readonly GlyphNode[];
}

/** The source is not one `<svg>` whose paint lives in its own attributes. */
export class UnreadableSvgError extends Data.TaggedError("UnreadableSvgError")<{
  readonly message: string;
}> {}

/** The `<svg>` attributes `Icon` sets itself, so a glyph never carries them. */
const OWNED =
  /^(?:xmlns(?::.*)?|width|height|class|style|role|id|aria-.*|data-.*)$/u;

/** A tag, or a comment, declaration or processing instruction to skip. */
const TAG =
  /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<![^>]*>|<(?<close>\/?)(?<tag>[\w:-]+)(?<attrs>(?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(?<selfClose>\/?)>/gu;
const ATTR =
  /(?<name>[\w:.-]+)\s*=\s*(?:"(?<double>[^"]*)"|'(?<single>[^']*)')/gu;

const decode = (value: string) =>
  value
    .replaceAll("&quot;", '"')
    .replaceAll("&apos;", "'")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&amp;", "&");

const attrsOf = (raw: string) =>
  [...raw.matchAll(ATTR)].map(({ groups = {} }) => {
    const { double, name = "", single } = groups;
    return [name, decode(double ?? single ?? "")] as const;
  });

const rootAttrs = (raw: string) => {
  const attrs: Record<string, string> = Object.fromEntries(
    attrsOf(raw).filter(([name]) => !OWNED.test(name)),
  );
  if (attrs.fill === undefined && attrs.stroke === undefined) {
    attrs.fill = "currentColor";
  }
  return attrs;
};

/**
 * A child's attributes. Effect UI sets an attribute with no namespace, so
 * `xlink:href` becomes SVG 2's `href`.
 */
const childAttrs = (raw: string) => {
  const attrs: Record<string, string> = {};
  for (const [name, value] of attrsOf(raw)) {
    if (name === "class") {
      return Result.fail(
        new UnreadableSvgError({
          message:
            "svg: a child's class paints it from CSS the glyph can't carry",
        }),
      );
    }
    attrs[name === "xlink:href" ? "href" : name] = value;
  }
  return Result.succeed(attrs);
};

interface Open {
  readonly tag: string;
  readonly attrs: Record<string, string>;
  readonly children: GlyphNode[];
}

const NOT_ONE_SVG = "svg: the source must be one <svg> element";

/**
 * Reads one `<svg>` document, as icon libraries ship it. Call it once per
 * glyph, at module level. Text content (a `<title>`'s) is dropped.
 *
 * A root with neither `fill` nor `stroke` takes the text color, where SVG
 * would paint it black. Returns `UnreadableSvgError` on anything but one
 * `<svg>` element, and on a `<style>` or a child's `class`, whose paint lives
 * in CSS.
 */
export const parseSvg = (
  source: string,
): Result.Result<Glyph, UnreadableSvgError> =>
  Result.gen(function* () {
    const stack: Open[] = [];
    let root: Open | undefined;
    for (const { groups } of source.matchAll(TAG)) {
      if (groups?.tag === undefined) continue;
      const { attrs: raw = "", close, selfClose, tag } = groups;
      if (close === "/") {
        if (stack.pop()?.tag !== tag) {
          return yield* Result.fail(
            new UnreadableSvgError({ message: `svg: unbalanced </${tag}>` }),
          );
        }
        continue;
      }
      if (tag === "style") {
        return yield* Result.fail(
          new UnreadableSvgError({
            message: "svg: a <style> paints the glyph from CSS it can't carry",
          }),
        );
      }
      const parent = stack.at(-1);
      if (parent === undefined && (tag !== "svg" || root !== undefined)) {
        return yield* Result.fail(
          new UnreadableSvgError({ message: NOT_ONE_SVG }),
        );
      }
      const open: Open = {
        tag,
        attrs: parent === undefined ? rootAttrs(raw) : yield* childAttrs(raw),
        children: [],
      };
      if (parent === undefined) root = open;
      else parent.children.push([tag, open.attrs, open.children]);
      if (selfClose !== "/") stack.push(open);
    }
    if (root === undefined || stack.length > 0) {
      return yield* Result.fail(
        new UnreadableSvgError({ message: NOT_ONE_SVG }),
      );
    }
    return { attrs: root.attrs, nodes: root.children };
  });

/** Reads a trusted static glyph at module initialization. Throws UnreadableSvgError for invalid input. */
export const svg = (source: string): Glyph =>
  Result.getOrThrowWith(parseSvg(source), (error) => error);

const drawNode = <M>(
  h: Html.H<M>,
  [tag, attrs, children = []]: GlyphNode,
): View.ContainerBuilder<M> =>
  h
    .el(tag)
    .attrs(attrs)
    .children(...children.map((child) => drawNode(h, child)));

/**
 * The glyph's `<svg>`, with `own` (size, aria) after its own attributes.
 * Each child takes the SVG namespace from its parent.
 */
export const drawGlyph = <M>(
  h: Html.H<M>,
  glyph: Glyph,
  own: Readonly<Record<string, string>>,
) =>
  h.svg
    .attrs({ xmlns: "http://www.w3.org/2000/svg", ...glyph.attrs, ...own })
    .children(...glyph.nodes.map((node) => drawNode(h, node)));
