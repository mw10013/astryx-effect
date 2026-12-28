/** The repository the page shows: its files, their last commits and its READMEs. */

export type EntryKind =
  | "folder"
  | "typescript"
  | "json"
  | "yaml"
  | "markdown"
  | "text";

export interface RepoEntry {
  /** The full path, so an entry's folder is a prefix of its id. */
  readonly id: string;
  readonly name: string;
  readonly kind: EntryKind;
  /** A folder's is the newest commit inside it, as `withRollups` finds it. */
  readonly commitMessage: string;
  readonly committedAt: number;
  readonly children?: readonly RepoEntry[];
}

export const ROOT_NAME = "canvas-editor";

/** A fixed clock, so an age reads the same on every visit. */
const NOW = Date.UTC(2026, 8, 9, 16, 0);

const minutesAgo = (count: number) => NOW - count * 60_000;
const hoursAgo = (count: number) => NOW - count * 3_600_000;
export const daysAgo = (count: number) => NOW - count * 86_400_000;

const nameOf = (path: string) => path.slice(path.lastIndexOf("/") + 1);

const file = (
  path: string,
  kind: EntryKind,
  commitMessage: string,
  committedAt: number,
): RepoEntry => ({
  id: path,
  name: nameOf(path),
  kind,
  commitMessage,
  committedAt,
});

const folder = (path: string, children: readonly RepoEntry[]): RepoEntry => ({
  id: path,
  name: nameOf(path),
  kind: "folder",
  commitMessage: "",
  committedAt: 0,
  children,
});

const TREE: readonly RepoEntry[] = [
  folder(".github", [
    folder(".github/workflows", [
      file(
        ".github/workflows/ci.yml",
        "yaml",
        "ci: cache the pnpm store between runs (#412)",
        hoursAgo(3),
      ),
      file(
        ".github/workflows/release.yml",
        "yaml",
        "ci: publish npm provenance on tagged releases (#398)",
        daysAgo(12),
      ),
    ]),
    file(
      ".github/PULL_REQUEST_TEMPLATE.md",
      "markdown",
      "docs: ask for a repro link in bug reports (#377)",
      daysAgo(61),
    ),
  ]),
  folder("docs", [
    folder("docs/architecture", [
      file(
        "docs/architecture/rendering.md",
        "markdown",
        "docs: explain the dirty-rect redraw path (#405)",
        daysAgo(5),
      ),
      file(
        "docs/architecture/state.md",
        "markdown",
        "docs: describe undo stack ownership (#390)",
        daysAgo(21),
      ),
    ]),
    file(
      "docs/README.md",
      "markdown",
      "docs: add an index for the docs folder (#411)",
      daysAgo(3),
    ),
    file(
      "docs/contributing.md",
      "markdown",
      "docs: document the release checklist (#402)",
      daysAgo(8),
    ),
    file(
      "docs/getting-started.md",
      "markdown",
      "docs: add a first-plugin walkthrough (#369)",
      daysAgo(64),
    ),
  ]),
  folder("src", [
    folder("src/components", [
      folder("src/components/canvas", [
        file(
          "src/components/canvas/Canvas.tsx",
          "typescript",
          "fix: keep pointer capture through a drag (#417)",
          hoursAgo(2),
        ),
        file(
          "src/components/canvas/layers.ts",
          "typescript",
          "feat: let a group be locked without hiding it (#413)",
          hoursAgo(9),
        ),
        file(
          "src/components/canvas/pointer.ts",
          "typescript",
          "fix: release capture when the window blurs (#417)",
          hoursAgo(2),
        ),
      ]),
      file(
        "src/components/Inspector.tsx",
        "typescript",
        "feat: group the transform fields into one panel (#409)",
        daysAgo(4),
      ),
      file(
        "src/components/Toolbar.tsx",
        "typescript",
        "refactor: derive tool state from the store (#396)",
        daysAgo(14),
      ),
    ]),
    folder("src/lib", [
      file(
        "src/lib/geometry.ts",
        "typescript",
        "perf: stop reallocating the bounds buffer (#414)",
        hoursAgo(20),
      ),
      file(
        "src/lib/serialize.ts",
        "typescript",
        "fix: round-trip empty groups without loss (#401)",
        daysAgo(9),
      ),
      file(
        "src/lib/shapes.ts",
        "typescript",
        "feat: add polygon and star primitives (#411)",
        daysAgo(3),
      ),
    ]),
    file(
      "src/main.ts",
      "typescript",
      "chore: move bootstrap behind a feature flag (#415)",
      daysAgo(1),
    ),
    file(
      "src/ui.tsx",
      "typescript",
      "fix: restore focus after the modal closes (#407)",
      daysAgo(6),
    ),
  ]),
  folder("tests", [
    file(
      "tests/geometry.test.ts",
      "typescript",
      "test: cover degenerate bounding boxes (#414)",
      hoursAgo(20),
    ),
    file(
      "tests/serialize.test.ts",
      "typescript",
      "test: add a fixture for nested groups (#401)",
      daysAgo(9),
    ),
  ]),
  file(
    ".gitignore",
    "text",
    "chore: ignore local coverage output (#380)",
    daysAgo(49),
  ),
  file(
    "LICENSE",
    "text",
    "chore: bump the copyright year (#352)",
    daysAgo(243),
  ),
  file(
    "README.md",
    "markdown",
    "docs: rewrite the install section (#418)",
    minutesAgo(30),
  ),
  file("package.json", "json", "chore: bump vite to 6.2 (#416)", hoursAgo(18)),
  file(
    "tsconfig.json",
    "json",
    "build: turn on verbatimModuleSyntax (#393)",
    daysAgo(35),
  ),
];

/**
 * Gives every folder the newest commit beneath it, message and date from the
 * same file. A pruned tree needs it again, since its folders hold less.
 */
const withRollups = (nodes: readonly RepoEntry[]): readonly RepoEntry[] =>
  nodes.map((node) => {
    if (node.children === undefined || node.children.length === 0) return node;
    const children = withRollups(node.children);
    const newest = children.reduce((latest, child) =>
      child.committedAt > latest.committedAt ? child : latest,
    );
    return {
      ...node,
      children,
      commitMessage: newest.commitMessage,
      committedAt: newest.committedAt,
    };
  });

export const ENTRIES = withRollups(TREE);

const isMatch = ({ name, commitMessage }: RepoEntry, needle: string) =>
  name.toLowerCase().includes(needle) ||
  commitMessage.toLowerCase().includes(needle);

/** Matches alone, without the folders kept around them. */
export const countMatches = (
  nodes: readonly RepoEntry[],
  needle: string,
): number =>
  nodes.reduce(
    (total, node) =>
      total +
      (isMatch(node, needle) ? 1 : 0) +
      countMatches(node.children ?? [], needle),
    0,
  );

/** Each branch with a match in it; a folder that alone matches stays whole. */
const prune = (
  nodes: readonly RepoEntry[],
  needle: string,
): readonly RepoEntry[] =>
  nodes.flatMap((node) => {
    const kept = prune(node.children ?? [], needle);
    if (kept.length > 0) return [{ ...node, children: kept }];
    return isMatch(node, needle) ? [node] : [];
  });

export const searchEntries = (needle: string) =>
  withRollups(prune(ENTRIES, needle));

export const folderIds = (nodes: readonly RepoEntry[]): readonly string[] =>
  nodes.flatMap(({ id, children = [] }) =>
    children.length === 0 ? [] : [id, ...folderIds(children)],
  );

const relativeFormat = new Intl.RelativeTimeFormat("en-US", {
  numeric: "auto",
});

const AGE_UNITS = [
  ["year", 365 * 86_400_000],
  ["month", 30 * 86_400_000],
  ["week", 7 * 86_400_000],
  ["day", 86_400_000],
  ["hour", 3_600_000],
  ["minute", 60_000],
] as const;

export const commitAge = (committedAt: number) => {
  const elapsed = NOW - committedAt;
  const unit = AGE_UNITS.find(([, size]) => elapsed >= size);
  return unit === undefined
    ? "just now"
    : relativeFormat.format(-Math.floor(elapsed / unit[1]), unit[0]);
};

const README = `## canvas-editor

A small, embeddable vector canvas. Draw shapes, group them, and serialise the
result to JSON that round-trips without loss.

### Install

\`\`\`bash
npm install canvas-editor
\`\`\`

### Usage

\`\`\`ts
const {Canvas} = await import('canvas-editor');

const canvas = new Canvas(document.querySelector('#root'));
canvas.add({kind: 'rect', x: 0, y: 0, width: 120, height: 80});
\`\`\`

### Status

| Area        | State    | Notes                                  |
| ----------- | -------- | -------------------------------------- |
| Rendering   | Stable   | Dirty-rect redraw, no full repaints    |
| Serialising | Stable   | Round-trips groups and nested shapes   |
| Plugins     | Beta     | API may change before 1.0              |

### Contributing

Read [the contributing guide](#) first. In short:

- One change per pull request, with a test that fails without it.
- Run \`npm test\` before pushing.
- Conventional commits — the changelog is generated from them.

> Issues tagged \`good first issue\` are a reasonable place to start.
`;

const DOCS_README = `## Documentation

How the canvas is put together, and how to work on it.

### Start here

- **getting-started.md** — install the package and draw your first shape.
- **contributing.md** — branch naming, the release checklist, how to get review.

### Architecture

The \`architecture/\` folder covers the parts that are hard to infer from the
source: how the dirty-rect redraw path decides what to repaint, and who owns
the undo stack.
`;

const READMES: Readonly<Record<string, string>> = {
  "": README,
  docs: DOCS_README,
};

const entriesIn = (folderId: string | null): readonly RepoEntry[] =>
  folderId === null
    ? ENTRIES
    : folderId
        .split("/")
        .reduce<readonly RepoEntry[]>(
          (entries, segment) =>
            entries.find(({ name }) => name === segment)?.children ?? [],
          ENTRIES,
        );

/** The README a folder holds; `null` is the root. */
export const readmeOf = (folderId: string | null) =>
  entriesIn(folderId).some(({ name }) => name === "README.md")
    ? READMES[folderId ?? ""]
    : undefined;
