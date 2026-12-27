import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Avatar",
  description:
    "A user's picture, with their initials or a person icon until it loads or when it fails.",
  examples: [
    {
      id: "sizes",
      title: "Sizes and shapes",
      description:
        "Five named sizes from 20 to 128 pixels, and circle, rounded and square shapes.",
      file: "AvatarSizes",
    },
    {
      id: "fallbacks",
      title: "Fallbacks",
      description:
        "A picture, a fallback picture when the first fails, the initials when both fail, and a person icon without a name.",
      file: "AvatarFallbacks",
    },
    {
      id: "presence",
      title: "Status and picture",
      description:
        "A status dot in the corner, and a picture that comes and goes, with the initials in its place.",
      file: "AvatarPresence",
    },
  ],
};
