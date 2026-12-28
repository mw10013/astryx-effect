import { stackItem } from "@astryxdesign/core/Stack/stackItem.stylex";
import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import {
  containerReveal,
  type ContainerRevealOptions,
  revealedContent,
  type RevealedContentOptions,
} from "astryx-effect/containerReveal.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";

interface Row {
  readonly label: string;
  readonly container?: ContainerRevealOptions;
  readonly content?: RevealedContentOptions;
}

const ROWS: readonly Row[] = [
  { label: "Follows the pointer" },
  { label: "Held active", container: { forceState: "active" } },
  { label: "Held inactive", container: { forceState: "inactive" } },
  { label: "Button held shown", content: { forceVisibility: "shown" } },
  { label: "Button held hidden", content: { forceVisibility: "hidden" } },
];

export const ContainerRevealHeld = <M>(h: Html.H<M>) =>
  VStack(h, { gap: 2, width: 360 }).children(
    ROWS.map(({ label, container, content }) =>
      Card(h, { padding: 2, xstyle: containerReveal(container) }).children(
        HStack(h, { gap: 2, vAlign: "center" }).children(
          Text(h, { xstyle: stackItem({ size: "fill" }) }).children(label),
          Button(h, {
            label: "Edit",
            size: "sm",
            xstyle: revealedContent({ isLayoutPreserved: true, ...content }),
          }),
        ),
      ),
    ),
  );
