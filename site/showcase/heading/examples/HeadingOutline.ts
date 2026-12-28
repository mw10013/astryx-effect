import { Heading } from "astryx-effect/Heading.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";

const TITLE =
  "Quarterly planning notes for the design systems team, with every open question";

export const HeadingOutline = <M>(h: Html.H<M>) =>
  VStack(h, { gap: 4, maxWidth: 320 }).children(
    VStack(h, { gap: 1 }).children(
      Heading(h, { level: 4, accessibilityLevel: 3 }).children(
        "Sidebar section",
      ),
      Text(h, { type: "supporting" }).children(
        "Drawn as level 4, announced as level 3.",
      ),
    ),
    Heading(h, {
      level: 3,
      maxLines: 1,
      hasTruncateTooltip: true,
    }).children(TITLE),
    Heading(h, { level: 3, color: "secondary", justify: "center" }).children(
      "Centered and secondary",
    ),
  );
