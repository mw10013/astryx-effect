import { Markdown } from "astryx-effect/Markdown.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";

const ANSWER =
  "Undo is free because every edit is a command [guide]. Groups undo as one [notes], as the guide says [guide].";

const SOURCES = {
  guide: { title: "Canvas guide", url: "https://example.com/guide" },
  notes: { title: "Release notes", url: "https://example.com/notes" },
};

export const MarkdownCitations = <M>(h: Html.H<M>) =>
  VStack(h, { gap: 4, width: "100%", maxWidth: 560 }).children(
    Markdown(h, { children: ANSWER, sources: SOURCES }),
    Markdown(h, {
      children: ANSWER,
      sources: SOURCES,
      citationStyle: "number",
    }),
  );
