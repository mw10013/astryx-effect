import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { EmptyState } from "astryx-effect/EmptyState.ts";
import { svg } from "astryx-effect/glyph.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import { FolderOpen as FolderOpenSvg } from "lucide-static";

const FolderOpen = svg(FolderOpenSvg);

export const EmptyStateCompact = Html.component({
  name: "EmptyStateCompact",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    HStack(h, { gap: 3, wrap: "wrap", hAlign: "center" }).children(
      Card(h, { width: 240 }).children(
        EmptyState(h, {
          isCompact: true,
          icon: Icon(h, { icon: FolderOpen, size: "md" }),
          title: "No files",
          description: "Drop files here to upload them.",
          actions: [
            Button(h, { label: "Upload", size: "sm", variant: "primary" }),
            Button(h, { label: "New folder", size: "sm" }),
          ],
        }),
      ),
      Card(h, { width: 240 }).children(
        EmptyState(h, {
          title: "No files",
          description: "The default spacing, for a page's main area.",
        }),
      ),
    ),
});
