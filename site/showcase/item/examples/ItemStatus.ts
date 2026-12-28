import { Badge } from "astryx-effect/Badge.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { Item } from "astryx-effect/Item.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";

export const ItemStatus = <M>(h: Html.H<M>) =>
  VStack(h, { gap: 1, width: 400, maxWidth: "100%" }).children(
    Item(h, {
      label: "Build passed",
      description: "Production deploy completed",
      startContent: Icon(h, { icon: "check", color: "success" }),
      endContent: Text(h, { color: "secondary" }).children("2m ago"),
    }),
    Item(h, {
      label: "High memory usage",
      description: "Worker pool is above the warning threshold",
      startContent: Icon(h, { icon: "warning", color: "warning" }),
      endContent: Badge(h, { label: "Warning", variant: "warning" }),
      isHighlighted: true,
    }),
    Item(h, {
      label: "Sync failed",
      description: "Retry after checking the service credentials",
      startContent: Icon(h, { icon: "error", color: "error" }),
      endContent: Badge(h, { label: "Action", variant: "error" }),
      isSelected: true,
    }),
  );
