import type { ShowcasePage } from "#site/showcase.ts";
export const showcase: ShowcasePage = {
  name: "AvatarStatusDot",
  description:
    "A filled dot, ring or minus shows a person's status. Its label joins the avatar's accessible name.",
  examples: [
    {
      id: "presence",
      title: "Presence at three sizes",
      description:
        "The avatar sets the dot size. Outside an avatar the dot has its own accessible name.",
      file: "AvatarStatusDotPresence",
    },
  ],
};
