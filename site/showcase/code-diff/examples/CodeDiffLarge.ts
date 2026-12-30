import { CodeDiff } from "astryx-effect/CodeDiff.ts";
import type * as Html from "effect/ui/html/Html";

const after = Array.from(
  { length: 2001 },
  (_, index) => `feature-${String(index + 1)}=enabled`,
).join("\n");

export const CodeDiffLarge = <M>(h: Html.H<M>) =>
  CodeDiff(h, {
    source: { path: "feature-flags.txt", before: null, after },
    maxHeight: 280,
  });
