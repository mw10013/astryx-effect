import { svg } from "astryx-effect/glyph.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { makeTabList } from "astryx-effect/TabList.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import {
  Archive as ArchiveSvg,
  Inbox as InboxSvg,
  Send as SendSvg,
} from "lucide-static";

const Archive = svg(ArchiveSvg);
const Inbox = svg(InboxSvg);
const Send = svg(SendSvg);

const Mailbox = Schema.Literals(["inbox", "sent", "archive"]);

const MailboxTabList = makeTabList({ value: Mailbox });

const TabListIconsMessage = UiSchema.TaggedEnum({
  SelectedMailbox: { value: Mailbox },
});

export const TabListIcons = Html.component({
  name: "TabListIcons",
  model: Schema.Struct({ mailbox: Mailbox }),
  message: TabListIconsMessage,
}).make({
  init: () => ({ mailbox: "inbox" as const }),
  update: ($, { value }) => $.evolve({ mailbox: () => value }),
  view: (h, model) =>
    VStack(h, { width: 420 }).children(
      MailboxTabList(
        h,
        {
          "aria-label": "Mailboxes",
          layout: "fill",
          hasDivider: true,
          props: { value: model.mailbox },
          onEmit: {
            Selected: ({ value }) =>
              TabListIconsMessage.SelectedMailbox({ value }),
          },
        },
        [
          {
            value: "inbox",
            label: "Inbox",
            icon: Icon(h, { icon: Inbox, size: "sm" }),
            endContent: Text(h, {
              type: "supporting",
              color: "secondary",
              hasTabularNumbers: true,
            }).children("12"),
          },
          {
            value: "sent",
            label: "Sent",
            icon: Icon(h, { icon: Send, size: "sm" }),
          },
          {
            value: "archive",
            label: "Archive",
            icon: Icon(h, { icon: Archive, size: "sm" }),
            disabled: true,
          },
        ],
      ),
    ),
});
