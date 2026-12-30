import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Timestamp",
  description:
    "An instant written as text: relative, like 2 hours ago, or a fixed date and time.",
  examples: [
    {
      id: "formats",
      title: "Formats",
      description:
        "The fixed formats, in UTC. Without timezoneID an absolute format writes the time in the zone of whatever draws it, so a server-drawn page names one.",
      file: "TimestampFormats",
    },
    {
      id: "relative",
      title: "Relative",
      description:
        "auto, the default, is relative within seven days and the date and time after; relative_short is the narrow phrase. now gives the instant they count from. Hover or focus a relative time for its full date, copyable. Each such timestamp under one parent takes a key.",
      file: "TimestampRelative",
    },
    {
      id: "live",
      title: "From the clock",
      description:
        "Without now, the page first shows the date and time in UTC, then reads the clock once the timestamp mounts. isLive reads it again while the text is relative. Two such timestamps under one parent each take a key.",
      file: "TimestampLive",
    },
    {
      id: "link",
      title: "As a link",
      description:
        "href makes the time a link, such as a comment's permalink, underlined on hover.",
      file: "TimestampLink",
    },
    {
      id: "hover-card",
      title: "Hover card",
      description:
        "tooltipEntries puts its rows in the hover card, on any format: one instant in several zones and formats, each row copyable with isCopyable. A linked timestamp opens it from the link.",
      file: "TimestampHoverCard",
    },
    {
      id: "locales",
      title: "French and Persian",
      description:
        "The French timestamp shows relative time. In the Persian scope, the display date uses the Persian calendar and system_date keeps its ISO form.",
      file: "TimestampLocales",
    },
  ],
};
