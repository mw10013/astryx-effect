import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";

const NOTE =
  "The whole folder moves to the Trash, with every image and note in it. You can restore it from the Trash for thirty days.";

export const TextTruncation = <M>(h: Html.H<M>) =>
  VStack(h, { gap: 4, width: 260 }).children(
    Text(h, { key: "one", maxLines: 1, hasTruncateTooltip: true }).children(
      NOTE,
    ),
    Text(h, { key: "two", maxLines: 2, hasTruncateTooltip: "below" }).children(
      NOTE,
    ),
    Text(h, { justify: "center", hasCapsize: true }).children(NOTE),
  );
