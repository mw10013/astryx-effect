import { Item } from "astryx-effect/Item.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";

const NOTE =
  "The kickoff moved to Thursday, so the agenda, the notes and the list of open questions all need one more pass before then.";

export const ItemText = <M>(h: Html.H<M>) =>
  VStack(h, { gap: 1, width: 360, maxWidth: "100%" }).children(
    Item(h, { label: "One line", description: NOTE }),
    Item(h, { label: "Two lines", description: NOTE, descriptionLines: 2 }),
    Item(h, { label: "Inline", description: NOTE, layout: "inline" }),
  );
