import { Card } from "astryx-effect/Card.ts";
import { svg } from "astryx-effect/glyph.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { List } from "astryx-effect/List.ts";
import { MoreMenu } from "astryx-effect/MoreMenu.ts";
import { StatusDot } from "astryx-effect/StatusDot.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import {
  Archive as ArchiveSvg,
  MailOpen as MailOpenSvg,
  Trash2 as TrashSvg,
} from "lucide-static";

const Archive = svg(ArchiveSvg);
const MailOpen = svg(MailOpenSvg);
const Trash = svg(TrashSvg);

const MAIL = [
  { id: "a", from: "Ada", subject: "Notes from Tuesday's review" },
  { id: "b", from: "Grace", subject: "The build is green again" },
  { id: "c", from: "Alan", subject: "Lunch on Thursday?" },
  { id: "d", from: "Katherine", subject: "Numbers for the launch" },
];

const ACTIONS = [
  { value: "read", label: "Mark as read" },
  { value: "archive", label: "Archive" },
  { value: "delete", label: "Delete" },
];

const ListSwipeMessage = UiSchema.TaggedEnum({
  Acted: { id: Schema.String, action: Schema.String },
  RequestedMenu: { id: Schema.UndefinedOr(Schema.String) },
});

export const ListSwipe = Html.component({
  name: "ListSwipe",
  model: Schema.Struct({
    ids: Schema.Array(Schema.String),
    read: Schema.Array(Schema.String),
    menu: Schema.UndefinedOr(Schema.String),
    status: Schema.String,
  }),
  message: ListSwipeMessage,
}).make({
  init: () => ({
    ids: MAIL.map(({ id }) => id),
    read: ["c"],
    menu: undefined,
    status: "Nothing done yet",
  }),
  update: {
    RequestedMenu: ($, { id }) => $.evolve({ menu: () => id }),
    Acted: ($, { id, action }) => {
      const from = MAIL.find((mail) => mail.id === id)?.from ?? "";
      const done = $.evolve({
        menu: () => undefined,
        status: () => `${from}: ${action}`,
      });
      return action === "read"
        ? done.evolve({ read: (read) => [...new Set([...read, id])] })
        : done.evolve({ ids: (ids) => ids.filter((other) => other !== id) });
    },
  },
  view: (h, model) => {
    const mail = MAIL.filter(({ id }) => model.ids.includes(id));
    const act = (id: string, action: string) =>
      ListSwipeMessage.Acted({ id, action });
    const containerId = h.id("layout");
    const stack = VStack(h, { gap: 3, width: 380, maxWidth: "100%" });
    return stack.id(containerId).children(
      Card(h, {}).children(
        List(
          h,
          {
            animatedLayout: { containerId },
            hasDividers: true,
            edge: "bleed",
            density: "spacious",
          },
          mail.map(({ id, from, subject }) => ({
            itemKey: id,
            label: from,
            description: subject,
            onPress: act(id, "read"),
            startContent: StatusDot(h, {
              label: model.read.includes(id) ? "Read" : "Unread",
              variant: model.read.includes(id) ? "neutral" : "accent",
            }),
            endContent: MoreMenu(h, {
              key: id,
              label: `Actions for ${from}`,
              size: "sm",
              props: { open: model.menu === id, items: ACTIONS },
              onEmit: {
                RequestedOpen: () => ListSwipeMessage.RequestedMenu({ id }),
                RequestedClose: () =>
                  ListSwipeMessage.RequestedMenu({ id: undefined }),
                Picked: ({ value }) => act(id, value),
                Highlighted: () => undefined,
                RequestedQuery: () => undefined,
                Settled: () => undefined,
              },
            }),
            swipe: {
              key: id,
              leading: [
                {
                  id: "read",
                  label: "Read",
                  icon: Icon(h, { icon: MailOpen, color: "inherit" }),
                  onActivate: act(id, "read"),
                },
              ],
              trailing: [
                {
                  id: "archive",
                  label: "Archive",
                  variant: "neutral",
                  icon: Icon(h, { icon: Archive, color: "inherit" }),
                  hasRemoval: true,
                  onActivate: act(id, "archive"),
                },
                {
                  id: "delete",
                  label: "Delete",
                  variant: "destructive",
                  icon: Icon(h, { icon: Trash, color: "inherit" }),
                  hasRemoval: true,
                  onActivate: act(id, "delete"),
                },
              ],
            },
          })),
        ),
      ),
      Text(h, { type: "supporting" })
        .attr("role", "status")
        .children(model.status),
    );
  },
});
