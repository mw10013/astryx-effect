import { parseSync } from "vite";

/**
 * One provenance comment in a port: the Astryx version it names and the
 * Astryx source paths, relative to `@astryxdesign/core/src`, that it says the
 * code below was copied or ported from.
 */
export interface Provenance {
  readonly line: number;
  readonly version: string;
  readonly paths: readonly string[];
}

const COMMENT_LINE = /^\s*(?:\/\/|\/\*\*?|\*)/u;
const COMMENT_PREFIX = /^\s*(?:\/\/|\/\*\*?|\*\/?)\s?/u;
const MARKER = /(?:copied|ported) from\s+Astryx\s+(?<version>\d+\.\d+\.\d+)/giu;
const ASTRYX_PATH = /`(?<path>[\w-]+(?:\/[\w.-]+)+\.tsx?)`/gu;

/**
 * The provenance comments in one port file's source. Each runs from its
 * "Copied from Astryx <version>" (or "ported from") to the next one or the
 * end of its comment, across lines, so a version or path wrapped onto a later
 * line counts.
 */
export function parseProvenance(source: string): readonly Provenance[] {
  const lines = source.split("\n");
  const found: Provenance[] = [];
  let index = 0;
  while (index < lines.length) {
    if (!COMMENT_LINE.test(lines[index] ?? "")) {
      index++;
      continue;
    }
    const first = index;
    while (index < lines.length && COMMENT_LINE.test(lines[index] ?? ""))
      index++;
    const block = lines.slice(first, index);
    const text = block
      .map((line) => line.replace(COMMENT_PREFIX, ""))
      .join("\n");
    const markers = [...text.matchAll(MARKER)];
    markers.forEach((marker, at) => {
      const tail = text.slice(marker.index, markers[at + 1]?.index);
      found.push({
        line: first + 1 + text.slice(0, marker.index).split("\n").length - 1,
        version: marker.groups?.version ?? "",
        paths: [
          ...new Set(
            [...tail.matchAll(ASTRYX_PATH)].map((m) => m.groups?.path ?? ""),
          ),
        ],
      });
    });
  }
  return found;
}

/**
 * The top-level StyleX declarations in an Astryx source file
 * (`const styles = stylex.create({...})`, `defineVars`, `defineMarker` and the
 * like), each whole and in source order: the parts a port copies.
 */
export function stylexBlocks(source: string): readonly string[] {
  return parseSync("astryx.tsx", source)
    .program.body.filter((node) => {
      const statement =
        node.type === "ExportNamedDeclaration" ? node.declaration : node;
      return (
        statement?.type === "VariableDeclaration" &&
        statement.declarations.some(
          ({ init }) =>
            init?.type === "CallExpression" &&
            init.callee.type === "MemberExpression" &&
            init.callee.object.type === "Identifier" &&
            init.callee.object.name === "stylex",
        )
      );
    })
    .map(({ start, end }) => source.slice(start, end));
}

/**
 * A StyleX block without its comments and the lines they leave blank, so two
 * versions that differ only in their comments compare equal.
 */
export function withoutComments(block: string): string {
  return parseSync("astryx.tsx", block)
    .comments.reduceRight(
      (code, { start, end }) => code.slice(0, start) + code.slice(end),
      block,
    )
    .split("\n")
    .map((line) => line.trimEnd())
    .filter((line) => line !== "")
    .join("\n");
}

/** The hunks of a unified diff, without its file headers. */
export function diffHunks(diff: string): string {
  const start = diff.search(/^@@/mu);
  return start === -1 ? "" : diff.slice(start).trimEnd();
}
