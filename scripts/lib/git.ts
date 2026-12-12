import path from "node:path";

import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as ChildProcess from "effect/process/ChildProcess";
import * as Stream from "effect/Stream";

class GitError extends Data.TaggedError("GitError")<{
  readonly args: readonly string[];
  readonly code: number;
  readonly stderr: string;
}> {
  override get message() {
    return `git ${this.args.join(" ")} exited with code ${String(this.code)}: ${this.stderr.trim()}`;
  }
}

// Drain both pipes while waiting so even a large diff cannot block the child.
export const git = Effect.fn("Git.run")(function* (
  args: readonly string[],
  options?: { readonly allowExitOne: boolean },
) {
  const handle = yield* ChildProcess.make("git", args, {
    cwd: path.join(import.meta.dirname, "../.."),
  });
  const [stdout, stderr, code] = yield* Effect.all(
    [
      Stream.mkString(Stream.decodeText(handle.stdout)),
      Stream.mkString(Stream.decodeText(handle.stderr)),
      handle.exitCode,
    ],
    { concurrency: "unbounded" },
  );
  if (code !== 0 && !(options?.allowExitOne === true && code === 1))
    return yield* new GitError({ args, code, stderr });
  return stdout;
}, Effect.scoped);
