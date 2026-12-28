import { Button } from "#astryx-effect/Button.ts";
import {
  containerReveal,
  revealedContent,
} from "#astryx-effect/containerReveal.ts";
import { HStack } from "#astryx-effect/HStack.ts";
import { Text } from "#astryx-effect/Text.ts";
import { VStack } from "#astryx-effect/VStack.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  RevealRow: (h, { props }) =>
    HStack(h, {
      gap: 2,
      vAlign: "center",
      xstyle: containerReveal(props.container),
    }).children(
      Text(h).children("Report.pdf"),
      VStack(h, { xstyle: revealedContent(props.content) }).children(
        Button(h, { label: "Edit", size: "sm" }),
      ),
      Text(h).children("2 MB"),
    ),
};
