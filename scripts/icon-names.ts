#!/usr/bin/env vpx
/**
 * Moves the ports from the hand-copied `DefaultIcon` and `StatusIcon` to
 * `Icon`'s name mode, which draws the registry's glyph. In each `src/` file,
 * `DefaultIcon(h, name, color, xstyle?, size = "sm")` and
 * `StatusIcon(h, name, size, color)` become `Icon(h, { icon: name, ... })`,
 * and their imports become `Icon`'s. Rerunning it changes nothing.
 *
 *   vpx scripts/icon-names.ts
 */
import path from "node:path";

import { NodeRuntime, NodeServices } from "@effect/platform-node";
import * as Command from "effect/cli/Command";
import * as Console from "effect/Console";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Predicate from "effect/Predicate";
import * as ChildProcess from "effect/process/ChildProcess";
import * as ChildProcessSpawner from "effect/process/ChildProcessSpawner";
import * as Schema from "effect/Schema";
import { parseSync } from "vite";

const SRC = path.join(import.meta.dirname, "..", "src");

/** Each helper's arguments after `h`, in order, as `Icon`'s props name them. */
const HELPERS = {
  DefaultIcon: {
    module: "defaultIcon.ts",
    params: ["icon", "color", "xstyle", "size"],
  },
  StatusIcon: { module: "statusIcon.ts", params: ["icon", "size", "color"] },
} as const;

type Helper = keyof typeof HELPERS;

const isHelper = (name: string): name is Helper => Object.hasOwn(HELPERS, name);

const MODULES = new Set<string>(
  Object.values(HELPERS).map(({ module }) => `./${module}`),
);

class FormatError extends Schema.TaggedError<FormatError>()("FormatError", {
  message: Schema.String,
}) {}

interface Span {
  readonly start: number;
  readonly end: number;
}

interface Edit extends Span {
  readonly text: string;
}

interface Call extends Span {
  readonly helper: Helper;
  readonly args: readonly Span[];
}

const applyEdits = (source: string, edits: readonly Edit[]) =>
  [...edits]
    .toSorted((a, b) => b.start - a.start)
    .reduce(
      (text, edit) =>
        text.slice(0, edit.start) + edit.text + text.slice(edit.end),
      source,
    );

const spanOf = (node: unknown): Span | undefined =>
  Predicate.hasProperty(node, "start") &&
  Predicate.hasProperty(node, "end") &&
  Predicate.isNumber(node.start) &&
  Predicate.isNumber(node.end)
    ? { start: node.start, end: node.end }
    : undefined;

/** Every call of a helper in an oxc AST. */
const calls = (node: unknown): Call[] => {
  if (Array.isArray(node))
    return node.flatMap((child: unknown) => calls(child));
  if (!Predicate.isObject(node)) return [];
  const inner = Object.values(node).flatMap((child) => calls(child));
  const span = spanOf(node);
  if (
    span !== undefined &&
    Predicate.hasProperty(node, "type") &&
    node.type === "CallExpression" &&
    Predicate.hasProperty(node, "callee") &&
    Predicate.hasProperty(node.callee, "name") &&
    Predicate.isString(node.callee.name) &&
    isHelper(node.callee.name) &&
    Predicate.hasProperty(node, "arguments") &&
    Array.isArray(node.arguments)
  ) {
    const args = node.arguments.map(spanOf).filter(Predicate.isNotUndefined);
    return [{ ...span, helper: node.callee.name, args }, ...inner];
  }
  return inner;
};

/** `Icon(h, { icon, ... })` in place of one helper call. */
const iconCall = (source: string, call: Call) => {
  const [h, ...rest] = call.args.map((arg) => source.slice(arg.start, arg.end));
  const props: Record<string, string> = {};
  HELPERS[call.helper].params.forEach((param, index) => {
    const arg = rest[index];
    if (arg !== undefined && arg !== "undefined") props[param] = arg;
  });
  if (call.helper === "DefaultIcon") props.size ??= '"sm"';
  if (props.color === '"inherit"') delete props.color;
  const fields = Object.entries(props)
    .map(([name, value]) => `${name}: ${value}`)
    .join(", ");
  return `Icon(${h ?? "h"}, { ${fields} })`;
};

/** The file with its helper calls moved, or `undefined` if it has none. */
const rewrite = (file: string, source: string) => {
  const { program } = parseSync(file, source, { lang: "ts" });
  const found = calls(program);
  if (found.length === 0) return undefined;
  const edits: Edit[] = found.map((call) => ({
    ...call,
    text: iconCall(source, call),
  }));
  const imports = program.body.filter(
    (statement) => statement.type === "ImportDeclaration",
  );
  const importsIcon = imports.some(
    (declaration) => declaration.source.value === "./Icon.ts",
  );
  imports
    .filter((declaration) => MODULES.has(declaration.source.value))
    .forEach((declaration, index) => {
      edits.push({
        start: declaration.start,
        end: declaration.end,
        text:
          index === 0 && !importsIcon
            ? 'import { Icon } from "./Icon.ts";'
            : "",
      });
    });
  return applyEdits(source, edits);
};

const run = Effect.fn("IconNames.run")(function* () {
  const fs = yield* FileSystem.FileSystem;
  const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
  const changed: string[] = [];
  for (const entry of yield* fs.readDirectory(SRC)) {
    if (!entry.endsWith(".ts") || MODULES.has(`./${entry}`)) continue;
    const file = path.join(SRC, entry);
    const next = rewrite(file, yield* fs.readFileString(file));
    if (next === undefined) continue;
    yield* fs.writeFileString(file, next);
    changed.push(file);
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
  yield* Console.log(`${String(changed.length)} files moved to Icon names`);
});

Command.make("icon-names", {}, () => run()).pipe(
  Command.withDescription(
    "Move DefaultIcon and StatusIcon calls to Icon's name mode",
  ),
  Command.run({ version: "1.0.0" }),
  Effect.catchTag(["FormatError", "PlatformError"], (error) =>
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
