import { Code } from "astryx-effect/Code.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";

export const CodeInText = <M>(h: Html.H<M>) =>
  VStack(h, { gap: 3, width: 360 }).children(
    Text(h, { as: "p" }).children(
      "Set ",
      Code(h).children("variant"),
      " to ",
      Code(h).children("primary"),
      " for the one main action on a page.",
    ),
    Text(h, { as: "p" }).children(
      "Run ",
      Code(h).children("vp run parity --only Code,Blockquote,ButtonGroup"),
      " to compare only those components.",
    ),
    Text(h, { as: "p", color: "secondary" }).children(
      "Its color can follow the text: ",
      Code(h, { color: "inherit" }).children("color: inherit"),
      ".",
    ),
  );
