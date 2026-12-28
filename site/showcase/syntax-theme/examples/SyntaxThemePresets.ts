import { dracula, githubLight, nord } from "@astryxdesign/core/theme/syntax";
import { CodeBlock } from "astryx-effect/CodeBlock.ts";
import { SyntaxTheme } from "astryx-effect/SyntaxTheme.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";

const CODE = `// Retry a flaky request three times
const load = (id: number) =>
  fetchUser(id).pipe(Effect.retry({ times: 3 }));`;

export const SyntaxThemePresets = <M>(h: Html.H<M>) =>
  VStack(h, { gap: 4, width: "100%" }).children(
    ...[dracula, nord, githubLight].map((theme) =>
      SyntaxTheme(h, {
        key: theme.name,
        theme,
        view: (own) =>
          CodeBlock(own, {
            code: CODE,
            language: "typescript",
            title: theme.name,
          }),
      }),
    ),
  );
