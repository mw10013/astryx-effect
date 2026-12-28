import { stackItem } from "@astryxdesign/core/Stack/stackItem.stylex";
import {
  containerReveal,
  revealedContent,
} from "astryx-effect/containerReveal.ts";
import { svg } from "astryx-effect/glyph.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { IconButton } from "astryx-effect/IconButton.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";
import { Download as DownloadSvg, Trash2 as Trash2Svg } from "lucide-static";

const Download = svg(DownloadSvg);
const Trash2 = svg(Trash2Svg);

const FILES = [
  { name: "Quarterly report.pdf", size: "2.4 MB" },
  { name: "Floor plan.png", size: "860 KB" },
  { name: "Budget.xlsx", size: "112 KB" },
];

export const ContainerRevealRows = <M>(h: Html.H<M>) =>
  VStack(h, { gap: 1, width: 360 }).children(
    FILES.map(({ name, size }) =>
      HStack(h, {
        gap: 2,
        vAlign: "center",
        height: 36,
        xstyle: containerReveal({ hoverDelay: 90 }),
      }).children(
        Text(h, { xstyle: stackItem({ size: "fill" }) }).children(name),
        HStack(h, { gap: 0.5, xstyle: revealedContent() }).children(
          IconButton(h, {
            label: `Download ${name}`,
            variant: "ghost",
            size: "sm",
            icon: Icon(h, { icon: Download, size: "sm" }),
          }),
          IconButton(h, {
            label: `Delete ${name}`,
            variant: "ghost",
            size: "sm",
            icon: Icon(h, { icon: Trash2, size: "sm" }),
          }),
        ),
        Text(h, {
          color: "secondary",
          xstyle: revealedContent({ isRevealInverted: true }),
        }).children(size),
      ),
    ),
  );
