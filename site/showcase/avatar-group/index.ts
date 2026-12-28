import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "AvatarGroup",
  description:
    "Avatars overlapping in a row, such as a task's watchers, with a +N for the ones not drawn.",
  examples: [
    {
      id: "actions",
      title: "Reviewer actions",
      description:
        "Use the arrow keys to reach the profile link and overflow button. Select Nina to filter reviewers or press +3 to show everyone.",
      file: "AvatarGroupActions",
    },
    {
      id: "sizes",
      title: "Sizes and shapes",
      description:
        "The group's size and shape win over each avatar's own. Each Avatar and the AvatarGroupOverflow take the group as avatarGroup.",
      file: "AvatarGroupSizes",
    },
    {
      id: "overflow",
      title: "Show the rest",
      description:
        "Slice the list yourself, and give AvatarGroupOverflow the count left. With a Popover's trigger as its element, it opens the full list.",
      file: "AvatarGroupPopover",
    },
  ],
};
