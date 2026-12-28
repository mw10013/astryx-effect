import { Button } from "astryx-effect/Button.ts";
import { svg } from "astryx-effect/glyph.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import type * as Html from "effect/ui/html/Html";
import { Plus as PlusSvg } from "lucide-static";

const Plus = svg(PlusSvg);

export const ButtonSizes = <M>(h: Html.H<M>) =>
  HStack(h, { gap: 2, vAlign: "center", wrap: "wrap" }).children(
    Button(h, { label: "Small", size: "sm" }),
    Button(h, { label: "Medium", size: "md" }),
    Button(h, { label: "Large", size: "lg" }),
    Button(h, {
      label: "Download all attachments",
      width: 136,
      hasTruncateTooltip: true,
    }),
    Button(h, {
      label: "Add",
      size: "md",
      isIconOnly: true,
      icon: Icon(h, { icon: Plus }),
    }),
  );
