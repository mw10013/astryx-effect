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
const STYLEX_CALL =
  /^(?:export )?const \w+[^=\n]* =\s+stylex\.\w+(?:<[^(\n]*>)?\(/gmu;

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

/** The index just past the `)` that closes the `(` before `open`, skipping strings and comments. */
const closingParen = (source: string, open: number) => {
  let depth = 1;
  let index = open;
  while (index < source.length && depth > 0) {
    const char = source[index];
    if (char === "/" && source[index + 1] === "/")
      index = source.indexOf("\n", index);
    else if (char === "/" && source[index + 1] === "*") {
      const close = source.indexOf("*/", index);
      index = close === -1 ? -1 : close + 1;
    } else if (char === '"' || char === "'" || char === "`") {
      index++;
      while (index < source.length && source[index] !== char)
        index += source[index] === "\\" ? 2 : 1;
    } else if (char === "(") depth++;
    else if (char === ")") depth--;
    if (index < 0) return source.length;
    index++;
  }
  return index;
};

/**
 * The top-level StyleX declarations in an Astryx source file
 * (`const styles = stylex.create({...})`, `defineVars`, `defineMarker` and the
 * like), each whole and in source order: the parts a port copies.
 */
export function stylexBlocks(source: string): readonly string[] {
  return [...source.matchAll(STYLEX_CALL)].map((match) => {
    const end = closingParen(source, match.index + match[0].length);
    const lineEnd = source.indexOf("\n", end);
    return source.slice(match.index, lineEnd === -1 ? undefined : lineEnd);
  });
}

/**
 * A StyleX block without its comments and the lines they leave blank, so two
 * versions that differ only in their comments compare equal.
 */
export function withoutComments(block: string): string {
  let code = "";
  let index = 0;
  while (index < block.length) {
    const char = block[index];
    if (char === "/" && block[index + 1] === "/") {
      const end = block.indexOf("\n", index);
      index = end === -1 ? block.length : end;
    } else if (char === "/" && block[index + 1] === "*") {
      const close = block.indexOf("*/", index);
      index = close === -1 ? block.length : close + 2;
    } else if (char === '"' || char === "'" || char === "`") {
      let end = index + 1;
      while (end < block.length && block[end] !== char)
        end += block[end] === "\\" ? 2 : 1;
      code += block.slice(index, end + 1);
      index = end + 1;
    } else {
      code += char;
      index++;
    }
  }
  return code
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
