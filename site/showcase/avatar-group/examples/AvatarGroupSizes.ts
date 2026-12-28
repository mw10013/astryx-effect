import { Avatar } from "astryx-effect/Avatar.ts";
import { AvatarGroup, AvatarGroupOverflow } from "astryx-effect/AvatarGroup.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";

const PEOPLE = ["Priya Shah", "Marcus Chen", "Sofia Alvarez"];
const GROUPS = [
  { size: "sm" },
  { size: "md" },
  { size: "lg" },
  { size: "lg", shape: "rounded" },
] as const;

export const AvatarGroupSizes = <M>(h: Html.H<M>) =>
  VStack(h, { gap: 4, hAlign: "center" }).children(
    GROUPS.map((look, index) =>
      AvatarGroup(h, look, (avatarGroup) => [
        ...PEOPLE.map((name) =>
          Avatar(h, { key: `${String(index)}-${name}`, name, avatarGroup }),
        ),
        AvatarGroupOverflow(h, { avatarGroup, count: 5 }),
      ]),
    ),
  );
