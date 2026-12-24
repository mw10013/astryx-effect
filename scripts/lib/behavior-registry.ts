import path from "node:path";

import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";

import { type Coverage, portsIn } from "#behavior/coverage.ts";
import type { Known } from "#behavior/known.ts";
import type { Subject } from "#behavior/trace.ts";

import { BehaviorError } from "./behavior-driver.ts";

const ROOT = path.join(import.meta.dirname, "../..");
const SUBJECTS = path.join(ROOT, "behavior/subjects");

export interface Registered {
  readonly subject: Subject;
  readonly known: readonly Known[];
  readonly witnesses: readonly string[];
}

const load = <A>(file: string) =>
  Effect.tryPromise({
    try: () => import(file) as Promise<A>,
    catch: (cause) =>
      new BehaviorError({ step: `load ${path.relative(ROOT, file)}`, cause }),
  });

const register = Effect.fn("BehaviorRegistry.register")(function* (
  name: string,
) {
  const at = (file: string) => path.join(SUBJECTS, name, file);
  const { subject } = yield* load<Pick<Registered, "subject">>(
    at("subject.ts"),
  );
  const { known } = yield* load<Pick<Registered, "known">>(at("known.ts"));
  const { witnesses } = yield* load<Pick<Registered, "witnesses">>(
    at("witnesses.ts"),
  );
  if (subject.name !== name) {
    return yield* new BehaviorError({
      step: `load ${name}`,
      cause: `its subject.ts names it ${subject.name}`,
    });
  }
  const registered: Registered = { subject, known, witnesses };
  return registered;
});

const names = Effect.fn("BehaviorRegistry.names")(function* (dir: string) {
  const fs = yield* FileSystem.FileSystem;
  return (yield* fs.readDirectory(path.join(ROOT, dir)))
    .filter((name) => !name.startsWith("."))
    .toSorted();
});

export const loadSubjects = Effect.fn("BehaviorRegistry.loadSubjects")(
  function* () {
    return yield* Effect.forEach(yield* names("behavior/subjects"), register);
  },
);

export const loadCoverage = Effect.fn("BehaviorRegistry.loadCoverage")(
  function* () {
    const fs = yield* FileSystem.FileSystem;
    const read = (dir: string, files: readonly string[]) =>
      Effect.forEach(files, (file) =>
        fs
          .readFileString(path.join(ROOT, dir, file))
          .pipe(Effect.map((text) => [file, text] as const)),
      );
    const sources = (yield* names("src")).filter((file) =>
      file.endsWith(".ts"),
    );
    const exempt = yield* read(
      "behavior/exempt",
      yield* names("behavior/exempt"),
    );
    const coverage: Coverage = {
      ports: portsIn(new Map(yield* read("src", sources))),
      subjects: yield* names("behavior/subjects"),
      exempt: new Map(
        exempt.map(([file, reason]) => [file.replace(/\.md$/u, ""), reason]),
      ),
      pending: yield* names("behavior/pending"),
    };
    return coverage;
  },
);
