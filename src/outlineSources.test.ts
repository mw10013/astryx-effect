import { assert, it } from "@effect/vitest";
import * as MarkdownParser from "effect/ui/html/MarkdownParser";

import { parseOutlineFromMarkdown } from "./Outline.ts";

it("projects headings with the IDs Markdown renders", () => {
  const source = [
    "# Release **notes**",
    "",
    "```text",
    "## This is code",
    "```",
    "",
    "## [Upgrade](#upgrade) the `CLI`",
    "",
    "# Release notes",
    "",
    "# Release notes 1",
  ].join("\n");
  const headings = [
    { id: "release-notes", label: "Release notes", level: 1 },
    { id: "upgrade-the-cli", label: "Upgrade the CLI", level: 2 },
    { id: "release-notes-1", label: "Release notes", level: 1 },
    { id: "release-notes-1-1", label: "Release notes 1", level: 1 },
  ];
  assert.deepEqual(parseOutlineFromMarkdown(source), headings);
  assert.deepEqual(
    parseOutlineFromMarkdown(
      MarkdownParser.parseMarkdownLenient(source).document,
    ),
    headings,
  );
});
