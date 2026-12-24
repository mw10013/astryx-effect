import { NO_VALUE, type Subject } from "#behavior/trace.ts";

export const subject: Subject = {
  name: "AppShell.wide",
  parts: {
    field: [{ role: "link", name: "Inbox" }],
    own: {
      skip: { role: "link", name: "Skip to content" },
      compose: { role: "button", name: "Compose" },
      reports: { role: "button", name: "Reports" },
      search: { role: "textbox", name: "Search mail" },
    },
  },
  variants: ["side", "both"],
  states: ["empty"],
  value: NO_VALUE,
  acts: ["field", "own:skip", "own:compose"],
  decorations: ["banner"],
  extra: [
    [
      { do: "press", part: "own:search" },
      { do: "decorate", decoration: "banner" },
    ],
  ],
  sides: ["effect"],
};
