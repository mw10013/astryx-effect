import * as Console from "effect/Console";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as ChildProcess from "effect/process/ChildProcess";
import * as ChildProcessSpawner from "effect/process/ChildProcessSpawner";

class FormatError extends Data.TaggedError("FormatError")<{
  readonly code: number;
}> {
  override get message() {
    return `vp fmt exited with code ${String(this.code)}`;
  }
}

export const formatFiles = Effect.fn("Cli.formatFiles")(function* (
  files: readonly string[],
) {
  if (files.length === 0) return;
  const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
  const code = yield* spawner.exitCode(
    ChildProcess.make("vp", ["fmt", ...files], {
      stdout: "inherit",
      stderr: "inherit",
    }),
  );
  if (code !== 0) return yield* new FormatError({ code });
});

export const reportFailure = (error: { readonly message: string }) =>
  Console.error(error.message).pipe(
    Effect.andThen(
      Effect.sync(() => {
        process.exitCode = 1;
      }),
    ),
  );
