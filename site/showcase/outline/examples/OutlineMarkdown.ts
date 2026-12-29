import { Grid } from "astryx-effect/Grid.ts";
import { Markdown } from "astryx-effect/Markdown.ts";
import { Outline, parseOutlineFromMarkdown } from "astryx-effect/Outline.ts";
import { ScrollableArea } from "astryx-effect/ScrollableArea.ts";
import type * as Html from "effect/ui/html/Html";

const ARTICLE = `## Plan the release
Pick a window and tell your team when the rollout begins.

### Prepare a backup
Save a copy before changing the deployment.

## Confirm the release
Open the status page and check that each service has recovered.

### Prepare a backup
After a successful rollout, take a new baseline snapshot.`;

const headings = parseOutlineFromMarkdown(ARTICLE);

export const OutlineMarkdown = <M>(h: Html.H<M>) =>
  Grid(h, { columns: { minWidth: 220, max: 2 }, gap: 4 }).children(
    Outline(h, { items: headings }),
    ScrollableArea(
      h,
      { label: "Release guide", height: 240 },
      Markdown(h, { children: ARTICLE }),
    ),
  );
