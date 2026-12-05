#!/usr/bin/env vpx
/**
 * Moves glyphs from `lucide`'s `IconNode`s to `lucide-static`'s SVG files
 * read with `svg`. In each `.ts` file under the given folders, an
 * `import { X } from "lucide"` becomes `import { X as XSvg } from
 * "lucide-static"` with `const X = svg(XSvg);` after the imports, so every
 * use of `X` draws the same glyph, read once. `IconNode` becomes `Glyph`.
 * Rerunning it changes nothing, since no `lucide` import is left.
 *
 *   vpx scripts/lucide-static.ts site parity src
 */
import path from "node:path";

import { NodeRuntime, NodeServices } from "@effect/platform-node";
import * as Argument from "effect/cli/Argument";
import * as Command from "effect/cli/Command";
import * as Console from "effect/Console";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Predicate from "effect/Predicate";
import * as ChildProcess from "effect/process/ChildProcess";
import * as ChildProcessSpawner from "effect/process/ChildProcessSpawner";
import * as Schema from "effect/Schema";
import { parseSync } from "vite";

const ROOT = path.join(import.meta.dirname, "..");

class FormatError extends Schema.TaggedError<FormatError>()("FormatError", {
  message: Schema.String,
}) {}

class UnmovableImportError extends Schema.TaggedError<UnmovableImportError>()(
  "UnmovableImportError",
  { message: Schema.String },
) {}

/** Where a file reaches `src/glyph.ts`: as the site's readers do, or by path. */
const glyphModule = (file: string) => {
  const relative = path.relative(ROOT, file);
  if (relative.startsWith("src/")) return "./glyph.ts";
  if (relative.startsWith("site/")) return "astryx-effect/glyph.ts";
  return "#astryx-effect/glyph.ts";
};

interface Span {
  readonly start: number;
  readonly end: number;
}

interface Edit extends Span {
  readonly text: string;
}

const applyEdits = (source: string, edits: readonly Edit[]) =>
  [...edits]
    .toSorted((a, b) => b.start - a.start)
    .reduce(
      (text, edit) =>
        text.slice(0, edit.start) + edit.text + text.slice(edit.end),
      source,
    );

/** Every identifier named `name` in an oxc AST, wherever it sits. */
const identifiers = (node: unknown, name: string): Span[] => {
  if (Array.isArray(node)) {
    return node.flatMap((child: unknown) => identifiers(child, name));
  }
  if (!Predicate.isObject(node)) return [];
  if (
    Predicate.hasProperty(node, "type") &&
    node.type === "Identifier" &&
    Predicate.hasProperty(node, "name") &&
    node.name === name &&
    Predicate.hasProperty(node, "start") &&
    Predicate.hasProperty(node, "end") &&
    Predicate.isNumber(node.start) &&
    Predicate.isNumber(node.end)
  ) {
    return [{ start: node.start, end: node.end }];
  }
  return Object.values(node).flatMap((child) => identifiers(child, name));
};

/** The file with its `lucide` imports moved, or `undefined` if it has none. */
const rewrite = Effect.fnUntraced(function* (file: string, source: string) {
  const { program } = parseSync(file, source, { lang: "ts" });
  const imports = program.body.filter(
    (statement) => statement.type === "ImportDeclaration",
  );
  const lucide = imports.filter(
    (declaration) => declaration.source.value === "lucide",
  );
  if (lucide.length === 0) return undefined;
  const glyphs: string[] = [];
  let usesIconNode = false;
  for (const declaration of lucide) {
    for (const specifier of declaration.specifiers) {
      if (specifier.type !== "ImportSpecifier") {
        return yield* new UnmovableImportError({
          message: `${file}: only named imports from "lucide" are moved`,
        });
      }
      const { imported, local } = specifier;
      if (imported.type !== "Identifier" || imported.name !== local.name) {
        return yield* new UnmovableImportError({
          message: `${file}: a renamed "lucide" import isn't moved`,
        });
      }
      if (local.name === "IconNode") usesIconNode = true;
      else glyphs.push(local.name);
    }
  }
  const glyphImport =
    glyphs.length === 0
      ? "import type { Glyph }"
      : usesIconNode
        ? "import { type Glyph, svg }"
        : "import { svg }";
  const importLines = [
    `${glyphImport} from "${glyphModule(file)}";`,
    ...(glyphs.length > 0
      ? [
          `import { ${glyphs.map((name) => `${name} as ${name}Svg`).join(", ")} } from "lucide-static";`,
        ]
      : []),
  ];
  const edits: Edit[] = lucide.map((declaration, index) => ({
    start: declaration.start,
    end: declaration.end,
    text: index === 0 ? importLines.join("\n") : "",
  }));
  const lastImport = imports.at(-1);
  if (glyphs.length > 0 && lastImport !== undefined) {
    edits.push({
      start: lastImport.end,
      end: lastImport.end,
      text: `\n\n${glyphs.map((name) => `const ${name} = svg(${name}Svg);`).join("\n")}`,
    });
  }
  const outsideLucide = (span: Span) =>
    !lucide.some(
      (declaration) =>
        span.start >= declaration.start && span.end <= declaration.end,
    );
  for (const span of identifiers(program, "IconNode").filter(outsideLucide)) {
    edits.push({ ...span, text: "Glyph" });
  }
  return applyEdits(source, edits);
});

const filesUnder = Effect.fnUntraced(function* (folder: string) {
  const fs = yield* FileSystem.FileSystem;
  const entries = yield* fs.readDirectory(folder, { recursive: true });
  return entries
    .filter(
      (entry) =>
        entry.endsWith(".ts") &&
        !entry.endsWith(".d.ts") &&
        !entry.split(path.sep).includes("node_modules"),
    )
    .map((entry) => path.join(folder, entry));
});

const run = Effect.fn("LucideStatic.run")(function* (
  folders: readonly string[],
) {
  const fs = yield* FileSystem.FileSystem;
  const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
  const changed: string[] = [];
  for (const folder of folders) {
    for (const file of yield* filesUnder(path.resolve(folder))) {
      const source = yield* fs.readFileString(file);
      const next = yield* rewrite(file, source);
      if (next === undefined) continue;
      yield* fs.writeFileString(file, next);
      changed.push(file);
    }
  }
  if (changed.length > 0) {
    const code = yield* spawner.exitCode(
      ChildProcess.make("vp", ["fmt", ...changed], {
        stdout: "inherit",
        stderr: "inherit",
      }),
    );
    if (code !== 0) {
      return yield* new FormatError({
        message: `vp fmt exited with code ${String(code)}`,
      });
    }
  }
  yield* Console.log(`${String(changed.length)} files moved to lucide-static`);
});

Command.make(
  "lucide-static",
  { folders: Argument.String("folder").pipe(Argument.variadic()) },
  ({ folders }) => run(folders),
).pipe(
  Command.withDescription(
    "Move lucide IconNode glyphs to lucide-static SVG files read with svg",
  ),
  Command.run({ version: "1.0.0" }),
  Effect.catchTag(
    ["FormatError", "PlatformError", "UnmovableImportError"],
    (error) =>
      Console.error(error.message).pipe(
        Effect.andThen(
          Effect.sync(() => {
            process.exitCode = 1;
          }),
        ),
      ),
  ),
  Effect.provide(NodeServices.layer),
  (effect) => {
    NodeRuntime.runMain(effect);
  },
);
