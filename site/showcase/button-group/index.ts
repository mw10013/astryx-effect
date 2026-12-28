import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "ButtonGroup",
  description:
    "Related buttons joined into one surface, with one tab stop and the arrow keys between them.",
  examples: [
    {
      id: "links",
      title: "Linked views",
      description:
        "Use the arrow keys to move between the preview and full-window links.",
      file: "ButtonGroupLinks",
    },
    {
      id: "actions",
      title: "Actions",
      description:
        "props.items lists the buttons, and each Button takes its place as buttonGroup beside its onPress. A disabled item keeps its place in the arrow order.",
      file: "ButtonGroupActions",
    },
    {
      id: "split",
      title: "Split button",
      description:
        "A DropdownMenu's trigger is a member too: the main action, joined to a menu of others.",
      file: "ButtonGroupSplit",
    },
    {
      id: "vertical",
      title: "Vertical and raised",
      description:
        "A vertical group moves with the up and down arrows. elevation lifts the whole group.",
      file: "ButtonGroupVertical",
    },
  ],
};
