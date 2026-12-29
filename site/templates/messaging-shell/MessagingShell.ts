// Copyright (c) Meta Platforms, Inc. and affiliates.
// Messaging fixtures and layout from Astryx 0.7.35 templates/pages/messaging-shell/page.tsx.

import { stackItem } from "@astryxdesign/core/Stack/stackItem.stylex";
import * as stylex from "@stylexjs/stylex";
import { AppShell } from "astryx-effect/AppShell.ts";
import { Avatar } from "astryx-effect/Avatar.ts";
import { Badge } from "astryx-effect/Badge.ts";
import { Button } from "astryx-effect/Button.ts";
import {
  ChatComposer,
  ChatDraft,
  emptyDraft,
} from "astryx-effect/ChatComposer.ts";
import { ChatLayout } from "astryx-effect/ChatLayout.ts";
import { ChatMessage } from "astryx-effect/ChatMessage.ts";
import { ChatMessageBubble } from "astryx-effect/ChatMessageBubble.ts";
import { ChatMessageList } from "astryx-effect/ChatMessageList.ts";
import { ChatMessageMetadata } from "astryx-effect/ChatMessageMetadata.ts";
import { Divider } from "astryx-effect/Divider.ts";
import { Drawer } from "astryx-effect/Drawer.ts";
import { EmptyState } from "astryx-effect/EmptyState.ts";
import { svg } from "astryx-effect/glyph.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { IconButton } from "astryx-effect/IconButton.ts";
import {
  Layout,
  LayoutContent,
  LayoutFooter,
  LayoutHeader,
  LayoutPanel,
} from "astryx-effect/Layout.ts";
import { SideNav, type SideNavRenderMode } from "astryx-effect/SideNav.ts";
import { SideNavHeading } from "astryx-effect/SideNavHeading.ts";
import { SideNavItem } from "astryx-effect/SideNavItem.ts";
import { SideNavSection } from "astryx-effect/SideNavSection.ts";
import { StatusDot } from "astryx-effect/StatusDot.ts";
import { Text } from "astryx-effect/Text.ts";
import { TextInput } from "astryx-effect/TextInput.ts";
import { Timestamp } from "astryx-effect/Timestamp.ts";
import { showToast, ToastProvider } from "astryx-effect/Toast.ts";
import { Tooltip } from "astryx-effect/Tooltip.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Command from "effect/ui/Command";
import * as Component from "effect/ui/Component";
import * as Html from "effect/ui/html/Html";
import * as HtmlCommand from "effect/ui/html/HtmlCommand";
import * as HtmlMount from "effect/ui/html/HtmlMount";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";
import {
  Hash,
  Inbox,
  Search,
  Settings,
  SquarePen,
  Users,
  X,
} from "lucide-static";
type Presence = "online" | "busy" | "offline";

interface User {
  name: string;
}

const USERS = {
  mira: { name: "Mira Chen" },
  devon: { name: "Devon Park" },
  sasha: { name: "Sasha Ortiz" },
  you: { name: "Riley Quinn" },
} satisfies Record<string, User>;

type UserId = keyof typeof USERS;

interface Channel {
  id: string;
  name: string;
  topic: string;
  unread: number;
}

const CHANNELS: Channel[] = [
  {
    id: "design-systems",
    name: "design-systems",
    topic: "Component APIs, tokens, and release coordination",
    unread: 0,
  },
  {
    id: "frontend-guild",
    name: "frontend-guild",
    topic: "Cross-team frontend practices",
    unread: 4,
  },
  {
    id: "releases",
    name: "releases",
    topic: "Release announcements and rollbacks",
    unread: 12,
  },
  { id: "random", name: "random", topic: "Everything else", unread: 0 },
];

interface DirectMessage {
  id: string;
  userId: UserId;
  presence: Presence;
  unread: number;
}

const DIRECT_MESSAGES: DirectMessage[] = [
  { id: "dm-mira", userId: "mira", presence: "online", unread: 0 },
  { id: "dm-devon", userId: "devon", presence: "busy", unread: 2 },
  { id: "dm-sasha", userId: "sasha", presence: "offline", unread: 0 },
];

const PRESENCE_VARIANT: Record<Presence, "success" | "error" | "neutral"> = {
  online: "success",
  busy: "error",
  offline: "neutral",
};

const PRESENCE_LABEL: Record<Presence, string> = {
  online: "Online",
  busy: "Busy",
  offline: "Offline",
};

interface StreamMessage {
  id: string;
  userId: UserId;
  time: string;
  bubbles: string[];
}

interface ThreadReply {
  id: string;
  userId: UserId;
  time: string;
  text: string;
}

const INITIAL_MESSAGES: Record<string, StreamMessage[]> = {
  "design-systems": [
    {
      id: "m1",
      userId: "mira",
      time: "2026-06-30T09:12:00",
      bubbles: [
        "Morning! The Timestamp component now supports a `system_date` format, worth switching the audit log over.",
        "I put the migration notes in the wiki under Decisions.",
      ],
    },
    {
      id: "m2",
      userId: "devon",
      time: "2026-06-30T09:15:00",
      bubbles: ["Nice. Does that unblock the incident console timeline work?"],
    },
    {
      id: "m3",
      userId: "you",
      time: "2026-06-30T09:17:00",
      bubbles: [
        "It does. I will pick that up after the template review.",
        "One question on the List density defaults: should channel sidebars use compact or balanced? The spec shows both.",
      ],
    },
    {
      id: "m4",
      userId: "sasha",
      time: "2026-06-30T09:24:00",
      bubbles: [
        "Heads up: the token sync job ran clean overnight, no drift between core and the theme packages.",
      ],
    },
    {
      id: "m5",
      userId: "mira",
      time: "2026-06-30T09:26:00",
      bubbles: ["Great, closing out the drift task then."],
    },
  ],
  "frontend-guild": [
    {
      id: "g1",
      userId: "devon",
      time: "2026-06-30T08:40:00",
      bubbles: [
        "Guild sync moved to Thursday this week to avoid the release freeze.",
      ],
    },
    {
      id: "g2",
      userId: "you",
      time: "2026-06-30T08:44:00",
      bubbles: ["Works for me. The agenda doc is updated."],
    },
  ],
  "dm-mira": [
    {
      id: "d1",
      userId: "mira",
      time: "2026-06-30T08:05:00",
      bubbles: ["Can you review the density note before standup?"],
    },
    {
      id: "d2",
      userId: "you",
      time: "2026-06-30T08:07:00",
      bubbles: ["On it, I will leave comments inline."],
    },
  ],
  "dm-devon": [
    {
      id: "d3",
      userId: "devon",
      time: "2026-06-30T09:30:00",
      bubbles: [
        "Pushed the timeline fix to a branch.",
        "Want to pair on the review after lunch?",
      ],
    },
  ],
};

const INITIAL_THREADS: Record<string, ThreadReply[]> = {
  m3: [
    {
      id: "t1",
      userId: "mira",
      time: "2026-06-30T09:19:00",
      text: "Compact for navigation surfaces. Balanced is for content lists where descriptions carry weight.",
    },
    {
      id: "t2",
      userId: "devon",
      time: "2026-06-30T09:21:00",
      text: "Agreed. The sidebar rows here are a good reference implementation.",
    },
  ],
};

const INITIAL_UNREAD: Record<string, number> = Object.fromEntries(
  [...CHANNELS, ...DIRECT_MESSAGES].map((item) => [item.id, item.unread]),
);

const styles = stylex.create({ cappedToPreview: { maxHeight: "100%" } });
const fill = stackItem({ size: "fill" });
const hash = svg(Hash);
const Draft = Schema.Struct({ draft: ChatDraft, revision: Schema.Number });
const Sent = Schema.Struct({
  id: Schema.String,
  time: Schema.String,
  text: Schema.String,
});
const Model = Schema.Struct({
  conversation: Schema.String,
  thread: Schema.NullOr(Schema.String),
  search: Schema.String,
  unread: Schema.Record(Schema.String, Schema.Number),
  narrow: Schema.Boolean,
  drawer: Schema.Boolean,
  nav: Schema.Boolean,
  width: Schema.Number,
  drafts: Schema.Record(Schema.String, Draft),
  sent: Schema.Record(Schema.String, Schema.Array(Sent)),
});
type Model = typeof Model.Type;
const Message = UiSchema.TaggedEnum({
  Screen: { narrow: Schema.Boolean },
  Nav: { open: Schema.Boolean },
  Resize: { width: Schema.Number },
  Search: { search: Schema.String },
  Open: { id: Schema.String },
  Thread: { id: Schema.NullOr(Schema.String) },
  Demo: { what: Schema.String },
  Edited: { id: Schema.String, draft: ChatDraft, revision: Schema.Number },
  Send: { id: Schema.String, text: Schema.String },
  Posted: { id: Schema.String, text: Schema.String, time: Schema.String },
});
type H = Html.H<typeof Message.Type>;
const Post = Command.make(
  "MessagingShell.Post",
  { args: { id: Schema.String, text: Schema.String } },
  ({ id, text }) =>
    Effect.map(DateTime.now, (now) =>
      Message.Posted({ id, text, time: DateTime.formatIso(now) }),
    ),
);
const action = (
  h: H,
  label: string,
  source: string,
  onPress: typeof Message.Type,
  key = label,
) =>
  Tooltip(h, {
    key,
    content: label,
    view: (tooltip) =>
      IconButton(h, {
        label,
        icon: Icon(h, { icon: svg(source), size: "sm", color: "inherit" }),
        size: "sm",
        variant: "ghost",
        onPress,
        tooltip: tooltip.trigger,
      }),
  });
const nav = (h: H, m: Model, renderMode: SideNavRenderMode) => {
  const query = m.search.trim().toLowerCase();
  const badge = (id: string) => {
    const count = m.unread[id] ?? 0;
    return count > 0
      ? Badge(h, { variant: "neutral", label: String(count) })
      : undefined;
  };
  return SideNav(h, {
    renderMode,
    resizable: {
      width: m.width,
      minWidth: 220,
      maxWidth: 360,
      onWidthChange: (width) => Message.Resize({ width }),
    },
    header: SideNavHeading(h, {
      heading: "Astryx HQ",
      icon: Avatar(h, {
        key: `workspace-${renderMode}`,
        name: "Astryx HQ",
        size: "sm",
      }),
      headerEndContent: action(
        h,
        "New message",
        SquarePen,
        Message.Demo({ what: "A new message" }),
        `new-message-${renderMode}`,
      ),
    }),
    topContent: TextInput(h, {
      key: "search",
      label: "Jump to",
      isLabelHidden: true,
      placeholder: "Jump to...",
      hasClear: true,
      startIcon: svg(Search),
      props: { value: m.search },
      onUpdate: ({ value }) => Message.Search({ search: value }),
    }),
    footer: SideNavSection(h, {
      title: "Account",
      isHeaderHidden: true,
      children: SideNavItem(h, {
        label: "Preferences",
        icon: svg(Settings),
      }).on("click", Message.Demo({ what: "Preferences" })),
    }),
    children: [
      SideNavSection(h, {
        title: "Channels",
        children: CHANNELS.filter((item) => item.name.includes(query)).map(
          ({ name, id }) =>
            SideNavItem(h, {
              label: name,
              icon: hash,
              isSelected: id === m.conversation,
              endContent: badge(id),
            })
              .key(id)
              .on("click", Message.Open({ id })),
        ),
      }),
      SideNavSection(h, {
        title: "Direct messages",
        children: DIRECT_MESSAGES.filter((item) =>
          USERS[item.userId].name.toLowerCase().includes(query),
        ).map(({ id, userId, presence }) =>
          SideNavItem(h, {
            label: USERS[userId].name,
            isSelected: id === m.conversation,
            endContent: HStack(h, { gap: 2, vAlign: "center" }).children(
              StatusDot(h, {
                label: PRESENCE_LABEL[presence],
                variant: PRESENCE_VARIANT[presence],
              }),
              badge(id),
            ),
          })
            .key(id)
            .on("click", Message.Open({ id })),
        ),
      }),
    ],
  });
};
const composer = (h: H, m: Model, id: string, label: string) =>
  ChatComposer(h, {
    key: id,
    label,
    placeholder: label,
    props: m.drafts[id] ?? { draft: emptyDraft, revision: 0 },
    onEmit: {
      Edited: ({ draft, revision }) => Message.Edited({ id, draft, revision }),
      Submitted: ({ text }) => Message.Send({ id, text }),
      Stopped: () => undefined,
      Queried: () => undefined,
      AddedFiles: () => undefined,
      RejectedFiles: () => undefined,
      PastedText: () => undefined,
      AcceptedSuggestion: () => undefined,
    },
  });
const ReplyButton = Html.ref("MessagingShell.reply", "button");
const group = (h: H, message: StreamMessage, count: number) => {
  const { id, bubbles, userId, time } = message;
  const name = USERS[userId].name;
  const self = userId === "you";
  return ChatMessage(
    h,
    {
      messageId: id,
      sender: self ? "user" : "assistant",
      avatar: self ? undefined : Avatar(h, { key: id, name, size: "md" }),
    },
    bubbles.map((text, index) => {
      const last = index === bubbles.length - 1;
      return ChatMessageBubble(
        h,
        {
          group:
            bubbles.length === 1
              ? undefined
              : index === 0
                ? "first"
                : last
                  ? "last"
                  : "middle",
          name: !self && index === 0 ? name : undefined,
          metadata: last
            ? ChatMessageMetadata(h, {
                timestamp: Timestamp(h, {
                  key: id,
                  value: time,
                  format: "time",
                }),
                footer:
                  count > 0
                    ? Button(h, {
                        label:
                          count === 1 ? "1 reply" : `${String(count)} replies`,
                        variant: "ghost",
                        size: "sm",
                        onPress: Message.Thread({ id }),
                      }).ref(ReplyButton.at(id))
                    : undefined,
              })
            : undefined,
        },
        text,
      );
    }),
  ).key(id);
};
const reply = (h: H, { id, userId, time, text }: ThreadReply) => {
  const name = USERS[userId].name;
  return HStack(h, { gap: 2, vAlign: "start" })
    .key(id)
    .children(
      Avatar(h, { key: `row-${id}`, name, size: "sm" }),
      VStack(h, { gap: 0.5, xstyle: fill }).children(
        HStack(h, { gap: 2, vAlign: "center" }).children(
          Text(h, { type: "body", weight: "bold" }).children(name),
          Text(h, { type: "supporting", color: "secondary" }).children(
            Timestamp(h, { key: `row-${id}`, value: time, format: "time" }),
          ),
        ),
        Text(h, { type: "body" }).children(text),
      ),
    );
};
const threadView = (h: H, m: Model, root: StreamMessage, title: string) =>
  Layout(h, {
    height: "fill",
    header: LayoutHeader(
      h,
      { hasDivider: true, padding: 3 },
      HStack(h, { gap: 2, vAlign: "center" }).children(
        VStack(h, { gap: 0, xstyle: fill }).children(
          Heading(h, { level: 4 }).children("Thread"),
          Text(h, {
            type: "supporting",
            color: "secondary",
            maxLines: 1,
          }).children(title),
        ),
        action(h, "Close thread", X, Message.Thread({ id: null })),
      ),
    ),
    content: LayoutContent(h, { padding: 3 }).children(
      VStack(h, { gap: 4 }).children(
        reply(h, { ...root, text: root.bubbles.at(-1) ?? "" }),
        Divider(h, {}),
        (INITIAL_THREADS[root.id] ?? []).map((row) => reply(h, row)),
        (m.sent[root.id] ?? []).map((row) =>
          reply(h, { ...row, userId: "you" }),
        ),
      ),
    ),
    footer: LayoutFooter(
      h,
      { padding: 3 },
      composer(h, m, root.id, "Reply in thread"),
    ),
  });

export const MessagingShell = Html.component({
  name: "MessagingShell",
  model: Model,
  message: Message,
}).make({
  init: () => ({
    conversation: "design-systems",
    thread: "m3",
    search: "",
    unread: INITIAL_UNREAD,
    narrow: false,
    drawer: false,
    nav: false,
    width: 260,
    drafts: {},
    sent: {},
  }),
  update: {
    Screen: ($, { narrow }) =>
      narrow === $.model.narrow ? $.model : $.evolve({ narrow, drawer: false }),
    Nav: ($, { open }) => $.evolve({ nav: open }),
    Resize: ($, { width }) => $.evolve({ width }),
    Search: ($, { search }) => $.evolve({ search }),
    Open: ($, { id }) =>
      $.evolve({
        conversation: id,
        thread: null,
        drawer: false,
        nav: false,
        unread: { ...$.model.unread, [id]: 0 },
      }),
    Thread: ($, { id }) => {
      const { thread, narrow } = $.model;
      const next = $.evolve({ thread: id, drawer: narrow && id !== null });
      return id === null && thread !== null && !narrow
        ? next.run(
            HtmlCommand.focus(ReplyButton.at(thread), () => Component.noop),
          )
        : next;
    },
    Demo: ($, { what }) =>
      $.send(
        ToastProvider,
        showToast({ body: `Demo: ${what} would open here`, uniqueID: what }),
      ),
    Edited: ($, { id, draft, revision }) =>
      $.evolve({ drafts: { ...$.model.drafts, [id]: { draft, revision } } }),
    Send: ($, { id, text }) => {
      const body = text.trim();
      if (!body) return $.model;
      const drafts = $.model.drafts;
      return $.evolve({
        drafts: {
          ...drafts,
          [id]: { draft: emptyDraft, revision: drafts[id]?.revision ?? 0 },
        },
      }).run(Post.make({ id, text: body }));
    },
    Posted: ($, { id, text, time }) => {
      const rows = $.model.sent[id] ?? [];
      return $.evolve({
        sent: {
          ...$.model.sent,
          [id]: [
            ...rows,
            { id: `sent-${id}-${String(rows.length)}`, text, time },
          ],
        },
      });
    },
  },
  view: (h, m) => {
    const channel = CHANNELS.find((item) => item.id === m.conversation);
    const dm = DIRECT_MESSAGES.find((item) => item.id === m.conversation);
    const title = channel?.name ?? USERS[dm?.userId ?? "you"].name;
    const target = channel ? `#${title}` : title;
    const stream: StreamMessage[] = [
      ...(INITIAL_MESSAGES[m.conversation] ?? []),
      ...(m.sent[m.conversation] ?? []).map(
        ({ id, time, text }): StreamMessage => ({
          id,
          userId: "you",
          time,
          bubbles: [text],
        }),
      ),
    ];
    const root = stream.find((item) => item.id === m.thread);
    return VStack(h, { height: "100%", gap: 0 })
      .onMount(
        HtmlMount.Size().pipe(
          Mount.map(({ width }) => Message.Screen({ narrow: width <= 1024 })),
        ),
      )
      .children(
        AppShell(h, {
          contentPadding: 0,
          xstyle: styles.cappedToPreview,
          sideNav: (renderMode) => nav(h, m, renderMode),
          mobileNav: {
            props: { open: m.nav },
            onEmit: {
              RequestedOpen: () => Message.Nav({ open: true }),
              RequestedClose: () => Message.Nav({ open: false }),
            },
          },
          children: [
            Layout(h, {
              height: "fill",
              header: LayoutHeader(
                h,
                { padding: 3, hasDivider: true },
                HStack(h, { gap: 3, vAlign: "center" }).children(
                  channel
                    ? Icon(h, { icon: hash, size: "sm" })
                    : Avatar(h, { key: "contact", name: title, size: "sm" }),
                  VStack(h, { gap: 0, xstyle: fill }).children(
                    Heading(h, { level: 3 }).children(title),
                    Text(h, {
                      type: "supporting",
                      color: "secondary",
                      maxLines: 1,
                    }).children(
                      channel?.topic ??
                        PRESENCE_LABEL[dm?.presence ?? "offline"],
                    ),
                  ),
                  channel &&
                    action(
                      h,
                      "Members",
                      Users,
                      Message.Demo({ what: `The #${title} member list` }),
                    ),
                ),
              ),
              content: LayoutContent(h, {
                padding: 0,
                isScrollable: false,
              }).children(
                VStack(h, { height: "100%" }).children(
                  ChatLayout(
                    h,
                    {
                      conversationId: m.conversation,
                      composer: composer(
                        h,
                        m,
                        m.conversation,
                        `Message ${target}`,
                      ),
                      emptyState: EmptyState(h, {
                        icon: Icon(h, { icon: svg(Inbox), size: "lg" }),
                        title: "No messages yet",
                        description:
                          "Start the conversation. Messages posted here are visible to everyone in it.",
                      }),
                    },
                    stream.length > 0
                      ? ChatMessageList(
                          h,
                          { density: "balanced", label: target },
                          stream.map((item) =>
                            group(
                              h,
                              item,
                              (INITIAL_THREADS[item.id]?.length ?? 0) +
                                (m.sent[item.id]?.length ?? 0),
                            ),
                          ),
                        )
                      : null,
                  ),
                ),
              ),
              end:
                root && !m.narrow
                  ? LayoutPanel(h, {
                      width: 340,
                      padding: 0,
                      hasDivider: true,
                    }).children(threadView(h, m, root, target))
                  : undefined,
            }),
            Drawer(
              h,
              {
                key: "thread-drawer",
                label: "Thread",
                width: 360,
                padding: 0,
                props: { open: m.narrow && m.drawer && root !== undefined },
                onEmit: {
                  RequestedOpen: () => undefined,
                  RequestedClose: () => Message.Thread({ id: null }),
                  Settled: () => undefined,
                  Snapped: () => undefined,
                },
              },
              () => (m.narrow && root ? threadView(h, m, root, target) : h.div),
            ),
          ],
        }),
      );
  },
});
