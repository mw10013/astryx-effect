import type { Showcase } from "#site/showcase.ts";

import { TimestampFormats } from "./examples/TimestampFormats.ts";
import timestampFormatsCode from "./examples/TimestampFormats.ts?raw";
import { TimestampHoverCard } from "./examples/TimestampHoverCard.ts";
import timestampHoverCardCode from "./examples/TimestampHoverCard.ts?raw";
import { TimestampLink } from "./examples/TimestampLink.ts";
import timestampLinkCode from "./examples/TimestampLink.ts?raw";
import { TimestampLive } from "./examples/TimestampLive.ts";
import timestampLiveCode from "./examples/TimestampLive.ts?raw";
import { TimestampRelative } from "./examples/TimestampRelative.ts";
import timestampRelativeCode from "./examples/TimestampRelative.ts?raw";

export const showcase: Showcase = {
  slug: "timestamp",
  name: "Timestamp",
  description:
    "An instant written as text: relative, like 2 hours ago, or a fixed date and time.",
  examples: [
    {
      id: "formats",
      title: "Formats",
      description:
        "The fixed formats, in UTC. Without timezoneID an absolute format writes the time in the zone of whatever draws it, so a server-drawn page names one.",
      code: timestampFormatsCode,
      render: (h) => TimestampFormats(h, {}),
    },
    {
      id: "relative",
      title: "Relative",
      description:
        "auto, the default, is relative within seven days and the date and time after; relative_short is the narrow phrase. now gives the instant they count from. Hover or focus a relative time for its full date, copyable. Each such timestamp under one parent takes a key.",
      code: timestampRelativeCode,
      render: (h) => TimestampRelative(h, {}),
    },
    {
      id: "live",
      title: "From the clock",
      description:
        "Without now, the page first shows the date and time in UTC, then reads the clock once the timestamp mounts. isLive reads it again while the text is relative. Two such timestamps under one parent each take a key.",
      code: timestampLiveCode,
      render: (h) => TimestampLive(h, {}),
    },
    {
      id: "link",
      title: "As a link",
      description:
        "href makes the time a link, such as a comment's permalink, underlined on hover.",
      code: timestampLinkCode,
      render: (h) => TimestampLink(h, {}),
    },
    {
      id: "hover-card",
      title: "Hover card",
      description:
        "tooltipEntries puts its rows in the hover card, on any format: one instant in several zones and formats, each row copyable with isCopyable. A linked timestamp opens it from the link.",
      code: timestampHoverCardCode,
      render: (h) => TimestampHoverCard(h, {}),
    },
  ],
};
