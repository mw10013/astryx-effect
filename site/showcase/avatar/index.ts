import type { Showcase } from "#site/showcase.ts";

import { AvatarFallbacks } from "./examples/AvatarFallbacks.ts";
import avatarFallbacksCode from "./examples/AvatarFallbacks.ts?raw";
import { AvatarPresence } from "./examples/AvatarPresence.ts";
import avatarPresenceCode from "./examples/AvatarPresence.ts?raw";
import { AvatarSizes } from "./examples/AvatarSizes.ts";
import avatarSizesCode from "./examples/AvatarSizes.ts?raw";

export const showcase: Showcase = {
  slug: "avatar",
  name: "Avatar",
  description:
    "A user's picture, with their initials or a person icon until it loads or when it fails.",
  examples: [
    {
      id: "sizes",
      title: "Sizes and shapes",
      description:
        "Five named sizes from 20 to 128 pixels, and circle, rounded and square shapes.",
      code: avatarSizesCode,
      render: (h) => AvatarSizes(h, {}),
    },
    {
      id: "fallbacks",
      title: "Fallbacks",
      description:
        "A picture, a fallback picture when the first fails, the initials when both fail, and a person icon without a name.",
      code: avatarFallbacksCode,
      render: (h) => AvatarFallbacks(h, {}),
    },
    {
      id: "presence",
      title: "Status and picture",
      description:
        "A status dot in the corner, and a picture that comes and goes, with the initials in its place.",
      code: avatarPresenceCode,
      render: (h) => AvatarPresence(h, {}),
    },
  ],
};
