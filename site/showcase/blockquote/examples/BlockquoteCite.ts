import { Blockquote } from "astryx-effect/Blockquote.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";

export const BlockquoteCite = <M>(h: Html.H<M>) =>
  VStack(h, { gap: 4, width: 400, maxWidth: "100%" }).children(
    Blockquote(
      h,
      {},
      "Perfection is reached not when there is nothing left to add, but when there is nothing left to take away.",
    ),
    Blockquote(
      h,
      { cite: "Priya L., Engineering Manager" },
      "New engineers used to need a week of design review. Now they ship polished screens on day one.",
    ),
  );
