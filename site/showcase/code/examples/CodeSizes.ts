import { Code } from "astryx-effect/Code.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";

export const CodeSizes = <M>(h: Html.H<M>) =>
  VStack(h, { gap: 3 }).children(
    Heading(h, { level: 3 }).children(
      "Upgrade to ",
      Code(h, { size: "inherit" }).children("effect@4"),
    ),
    Text(h, { type: "supporting" }).children(
      "Changed in ",
      Code(h, { size: "inherit" }).children("package.json"),
    ),
  );
