import { Markdown } from "astryx-effect/Markdown.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";

const REPLY = `Two things to check:

- The \`lockfile\` is committed
- Node is **22** or later

Then run it again.`;

export const MarkdownInline = <M>(h: Html.H<M>) =>
  VStack(h, { gap: 4, width: "100%", maxWidth: 560 }).children(
    Markdown(h, { children: REPLY, density: "compact" }),
    Text(h, { type: "supporting" }).children(
      "Commit: ",
      Markdown(h, {
        children: "Add **undo** to `canvas.add`",
        display: "inline",
      }),
    ),
  );
