import { NO_VALUE, type Subject } from "#behavior/trace.ts";

export const subject: Subject = {
  name: "AppShell",
  parts: {
    field: [{ role: "button", name: "Open navigation" }],
    own: {
      close: {
        role: "button",
        name: "Close navigation",
        isInPopup: true,
        closes: true,
      },
      inbox: { role: "link", name: "Inbox", isInPopup: true },
      compose: {
        role: "button",
        name: "Compose",
        isInPopup: true,
        closes: true,
      },
      // A disclosure: picking it shows its rows and leaves the drawer open.
      reports: { role: "button", name: "Reports", isInPopup: true },
      search: { role: "textbox", name: "Search mail" },
    },
  },
  // Its navs: a side nav alone, with a top nav.
  variants: ["side", "both"],
  states: ["empty"],
  value: NO_VALUE,
  popup: "dialog",
  acts: ["own:inbox", "own:compose", "own:reports"],
  phoneVariants: ["side", "both"],
  // The app announces something above the navs.
  decorations: ["banner"],
  extra: [
    [
      { do: "press", part: "own:search" },
      { do: "decorate", decoration: "banner" },
    ],
    [
      { do: "press", part: "field" },
      { do: "decorate", decoration: "banner" },
      { do: "key", key: "Escape" },
    ],
  ],
  sides: ["effect"],
};
