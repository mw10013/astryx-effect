import { globSync } from "node:fs";
import path from "node:path";

const ROOT = path.join(import.meta.dirname, "..");

/**
 * Names files this test's result hangs on that it doesn't import: a page it
 * opens in a browser, a file it reads, a server's source. `vp run test` runs a
 * test again only when a file it imports or names here changes.
 *
 * Vitest keeps the list in its worker's state, and has no public way to add to
 * it, so this throws should the state move.
 */
export const recordInputs = (files: Iterable<string>) => {
  const { __vitest_worker__: worker } = globalThis as {
    __vitest_worker__?: { readonly dependencies?: Set<string> };
  };
  if (worker?.dependencies === undefined)
    throw new Error(
      "Vitest no longer records a test's files where test/inputs.ts adds to them, so `vp run test` would skip tests it must run.",
    );
  for (const file of files) worker.dependencies.add(file);
};

/**
 * Names every file under these folders of the repo, and the folders, so that
 * a file added to one counts too.
 */
export const recordFolders = (...folders: readonly string[]) => {
  recordInputs(
    folders.flatMap((folder) => [
      path.join(ROOT, folder),
      ...globSync(`${folder}/**/*`, { cwd: ROOT }).map((file) =>
        path.join(ROOT, file),
      ),
    ]),
  );
};

/** The name, beside the built pages, of the list of files each came from. */
export const PAGE_INPUTS = "inputs.json";
