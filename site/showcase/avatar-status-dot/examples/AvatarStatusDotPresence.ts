import { Avatar } from "astryx-effect/Avatar.ts";
import { AvatarStatusDot } from "astryx-effect/AvatarStatusDot.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";
const PEOPLE = [
  { name: "Nina Shah", size: "md", variant: "success", label: "Online" },
  { name: "Will Park", size: "lg", variant: "neutral", label: "Away" },
  { name: "Ari Ruiz", size: 96, variant: "error", label: "Busy" },
] as const;
export const AvatarStatusDotPresence = <M>(h: Html.H<M>) =>
  VStack(h, { gap: 4 }).children(
    PEOPLE.map(({ name, size, variant, label }) =>
      HStack(h, { gap: 4, vAlign: "center" }).children(
        Avatar(h, {
          name,
          key: name,
          size,
          status: { dot: { variant, label } },
        }),
        Text(h).children(name),
        AvatarStatusDot(h, { variant, label }),
        Text(h, { type: "supporting" }).children(label),
      ),
    ),
  );
