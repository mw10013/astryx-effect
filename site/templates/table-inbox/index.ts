import { ToastViewport } from "astryx-effect/Toast.ts";

import type { Template } from "#site/templates.ts";

import actions from "./actions.ts?raw";
import columns from "./columns.ts?raw";
import composer from "./Composer.ts?raw";
import conversationPane from "./ConversationPane.ts?raw";
import data from "./data.ts?raw";
import { TableInbox } from "./TableInbox.ts";
import tableInbox from "./TableInbox.ts?raw";

const FILES = {
  TableInbox: tableInbox,
  ConversationPane: conversationPane,
  Composer: composer,
  columns,
  actions,
  data,
};

export const template: Template = {
  slug: "table-inbox",
  name: "Table - Inbox",
  description:
    "A support inbox whose rows open a thread in a resizable reading pane, trade their time for actions on hover, and answer from a composer that leaves the list in use.",
  code: Object.entries(FILES)
    .map(([name, source]) => `// ${name}.ts\n${source}`)
    .join("\n"),
  render: (h) => ToastViewport(h, { view: () => TableInbox(h, {}) }),
};
