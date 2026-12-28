import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Banner",
  description:
    "A status message with a title, an optional description and actions, colored by its status.",
  examples: [
    {
      id: "statuses",
      title: "Statuses",
      description:
        "Info, success, warning and error, each with its own icon and color; role alert marks the urgent one.",
      file: "BannerStatuses",
    },
    {
      id: "dismiss",
      title: "Actions and dismissal",
      description:
        "isDismissable adds a close button. The app uses onDismiss to offer a way to bring the banner back.",
      file: "BannerDismiss",
    },
    {
      id: "details",
      title: "Details and containers",
      description:
        "Set collapsible to hide details behind a button. Pass { defaultIsOpen: true } to start open. Without collapsible, children stay visible.",
      file: "BannerDetails",
    },
  ],
};
