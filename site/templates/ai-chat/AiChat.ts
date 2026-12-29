// Copyright (c) Meta Platforms, Inc. and affiliates.
// Document and conversation from Astryx 0.7.35 templates/pages/ai-chat/page.tsx.

import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import {
  ChatComposer,
  ChatDraft,
  emptyDraft,
} from "astryx-effect/ChatComposer.ts";
import { ChatLayout } from "astryx-effect/ChatLayout.ts";
import { CopyCode } from "astryx-effect/CodeBlock.ts";
import { Dialog, DialogHeader } from "astryx-effect/Dialog.ts";
import { DropdownMenu } from "astryx-effect/DropdownMenu.ts";
import { svg } from "astryx-effect/glyph.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { IconButton } from "astryx-effect/IconButton.ts";
import { Layout, LayoutContent } from "astryx-effect/Layout.ts";
import { Markdown } from "astryx-effect/Markdown.ts";
import { ResizeHandle } from "astryx-effect/ResizeHandle.ts";
import { Section } from "astryx-effect/Section.ts";
import { Text } from "astryx-effect/Text.ts";
import { showToast, ToastProvider } from "astryx-effect/Toast.ts";
import { Toolbar, type ToolbarParts } from "astryx-effect/Toolbar.ts";
import { VisuallyHidden } from "astryx-effect/VisuallyHidden.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as HtmlMount from "effect/ui/html/HtmlMount";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";
import {
  AtSign,
  Clipboard,
  Ellipsis,
  FileText,
  Paperclip,
  Share,
  X,
} from "lucide-static";

import { ARTIFACT_TITLE, conversation } from "./Conversation.ts";

const ARTIFACT_SUBTITLE = "Document · Updated just now";

const ARTIFACT_CONTENT = `## Overview

Our API gateway authenticates every request with a short-lived JWT access token. Until now, an expired token meant an immediate \`401\` — even when the user still held a valid refresh token. This document describes the silent-refresh flow we just shipped and how we're rolling it out.

## The Problem

Token validation ran **before** any refresh logic, so the middleware rejected expired tokens outright:

1. A request arrives with an expired access token
2. \`validateToken()\` throws \`TokenExpiredError\`
3. The catch block returns \`401\` — \`refreshToken()\` is never reached

The result was users getting logged out whenever an access token lapsed mid-session.

## The Fix

The middleware now catches \`TokenExpiredError\` specifically and attempts a silent refresh before rejecting. On success it reissues an access token and continues the request; on failure it falls back to \`401\`.

- **Transparent** — valid sessions never see an interruption
- **Safe** — a missing or invalid refresh token still returns \`401\`
- **Cheap** — refresh only runs on the expiry path, not on every request

## Testing

The refresh path is covered end to end:

| Scenario | Expected |
|----------|----------|
| Valid token passes through | \`200\` |
| Expired token, valid refresh | \`200\` + new access token |
| Expired token, invalid refresh | \`401\` |
| Malformed token | \`401\` |

## Rollout & Monitoring

1. Ship behind the \`silent_refresh\` flag at 5% of traffic
2. Watch the \`auth.refresh.success\` and \`auth.refresh.failure\` counters
3. Alert if the failure rate exceeds **2%** over any 5-minute window
4. Ramp to 100% once metrics hold steady for 24 hours`;
const PANEL_WIDTH_KEY = "astryx-effect.ai-chat.panel-width";
const ReadPanelWidth = Mount.make("AiChat.ReadPanelWidth", {}, () =>
  Effect.try(() => Number(localStorage.getItem(PANEL_WIDTH_KEY))).pipe(
    Effect.orElseSucceed(() => 640),
    Effect.map((width) => (width >= 480 && width <= 960 ? width : 640)),
  ),
);
const SavePanelWidth = Command.make(
  "AiChat.SavePanelWidth",
  { args: { width: Schema.Number } },
  ({ width }) =>
    Effect.try(() => {
      localStorage.setItem(PANEL_WIDTH_KEY, String(width));
    }).pipe(Effect.ignore),
);

const Message = UiSchema.TaggedEnum({
  Screen: { width: Schema.Number },
  Show: { open: Schema.Boolean },
  Resized: { width: Schema.Number },
  Committed: { width: Schema.Number },
  Menu: { name: Schema.String },
  Picked: { action: Schema.String },
  Copied: { status: Schema.String },
  Edited: { draft: ChatDraft, revision: Schema.Number },
  Sent: {},
  Demo: { body: Schema.String },
});
const Model = Schema.Struct({
  draft: ChatDraft,
  revision: Schema.Number,
  mode: Schema.String,
  menu: Schema.String,
  mobile: Schema.Boolean,
  limit: Schema.Number,
  panel: Schema.Boolean,
  dialog: Schema.Boolean,
  width: Schema.Number,
});
type Model = typeof Model.Type;
type H = Html.H<typeof Message.Type>;
const versions = [
  { value: "v2", label: "v2 (current)" },
  { value: "v1", label: "v1" },
];
const actions = [
  ...versions,
  { value: "copy", label: "Copy" },
  { value: "share", label: "Share" },
];
const modes = [
  { value: "Ask", label: "Ask" },
  { value: "Edit", label: "Edit" },
];
const menu = (
  h: H,
  m: Model,
  label: string,
  items: typeof modes,
  toolbar?: ToolbarParts,
) =>
  DropdownMenu(h, {
    key: label,
    props: { open: m.menu === label, items },
    items: items.map(({ value }) => ({ value })),
    onEmit: {
      RequestedOpen: () => Message.Menu({ name: label }),
      RequestedClose: () => Message.Menu({ name: "" }),
      Picked: ({ value }) => Message.Picked({ action: value }),
      Highlighted: () => undefined,
      RequestedQuery: () => undefined,
      Settled: () => undefined,
    },
    renderTrigger: ({ trigger }) =>
      Button(h, {
        label,
        size: "sm",
        variant: "ghost",
        isIconOnly: items === actions,
        icon: items === actions ? Icon(h, { icon: svg(Ellipsis) }) : undefined,
        element: trigger({
          element:
            toolbar?.button({ element: h.button, value: label }) ?? h.button,
        }),
      }),
  });
const action = (
  h: H,
  label: string,
  glyph: string,
  onPress: typeof Message.Type,
  toolbar?: ToolbarParts,
) =>
  IconButton(h, {
    label,
    variant: "ghost",
    size: "sm",
    icon: Icon(h, { icon: svg(glyph), size: "sm" }),
    element: (
      toolbar?.button({ element: h.button, value: label }) ?? h.button
    ).on("click", onPress),
  });
const article = (h: H) =>
  Section(
    h,
    { variant: "transparent" },
    VStack(h, { gap: 2, maxWidth: 720 })
      .style({ marginInline: "auto" })
      .children(
        Heading(h, { level: 1, accessibilityLevel: 2 }).children(
          ARTIFACT_TITLE,
        ),
        Markdown(h, { children: ARTIFACT_CONTENT }),
      ),
  );
const documentPanel = (h: H, m: Model) =>
  Card(h, { height: "100%", variant: "transparent", padding: 0 })
    .style({ width: `${String(m.width)}px`, maxWidth: "65%", flexShrink: "0" })
    .children(
      Layout(h, {
        height: "fill",
        padding: 0,
        header: Toolbar(h, {
          label: "Artifact actions",
          dividers: ["bottom"],
          props: {
            items: ["v2", "Copy", "Share", "Close document"].map((value) => ({
              value,
            })),
          },
          startContent: () =>
            HStack(h, { gap: 3, vAlign: "center" }).children(
              Icon(h, { icon: svg(FileText), size: "sm", color: "secondary" }),
              VStack(h, { gap: 0 }).children(
                Text(h, { type: "label", weight: "semibold" }).children(
                  ARTIFACT_TITLE,
                ),
                Text(h, { type: "supporting", color: "secondary" }).children(
                  ARTIFACT_SUBTITLE,
                ),
              ),
            ),
          endContent: (toolbar) => [
            menu(h, m, "v2", versions, toolbar),
            action(
              h,
              "Copy",
              Clipboard,
              Message.Picked({ action: "copy" }),
              toolbar,
            ),
            action(
              h,
              "Share",
              Share,
              Message.Picked({ action: "share" }),
              toolbar,
            ),
            action(
              h,
              "Close document",
              X,
              Message.Show({ open: false }),
              toolbar,
            ),
          ],
        }),
        content: LayoutContent(h, { padding: 0 }).children(article(h)),
      }),
    );
const composer = (h: H, m: Model) =>
  ChatComposer(h, {
    label: "Message",
    placeholder: m.mode === "Ask" ? "Ask anything..." : "Describe your edit...",
    props: { draft: m.draft, revision: m.revision },
    headerActions: [
      action(
        h,
        "Mention",
        AtSign,
        Message.Demo({
          body: "Demo: a list of people to mention would open here",
        }),
      ),
      action(
        h,
        "Attach",
        Paperclip,
        Message.Demo({ body: "Demo: a file picker would open here" }),
      ),
    ],
    footerActions: () => menu(h, m, m.mode, modes),
    onEmit: {
      Edited: ({ draft, revision }) => Message.Edited({ draft, revision }),
      Submitted: () => Message.Sent(),
      Stopped: () => undefined,
      Queried: () => undefined,
      AddedFiles: () => undefined,
      RejectedFiles: () => undefined,
      PastedText: () => undefined,
      AcceptedSuggestion: () => undefined,
    },
  });
export const AiChat = Html.component({
  name: "AiChat",
  model: Model,
  message: Message,
}).make({
  init: () => ({
    draft: emptyDraft,
    revision: 0,
    mode: "Ask",
    menu: "",
    panel: true,
    mobile: false,
    limit: 960,
    dialog: false,
    width: 640,
  }),
  update: {
    Screen: ($, { width }) => {
      const mobile = width <= 767;
      const limit = Math.min(960, Math.floor(width * 0.65));
      return $.evolve({
        mobile,
        limit,
        ...(mobile === $.model.mobile ? {} : { dialog: false, menu: "" }),
      });
    },
    Show: ($, { open }) =>
      $.evolve($.model.mobile ? { dialog: open } : { panel: open }),
    Resized: ($, { width }) => $.evolve({ width }),
    Committed: ($, { width }) =>
      $.run(SavePanelWidth.make({ width }).pipe(Command.asNoop)),
    Menu: ($, { name }) => $.evolve({ menu: name }),
    Picked: ($, { action }) => {
      const next = $.evolve({ menu: "" });
      if (action === "copy")
        return next.run(
          CopyCode.make({ code: ARTIFACT_CONTENT }).pipe(
            Command.map((status) => Message.Copied({ status })),
          ),
        );
      if (action === "Ask" || action === "Edit")
        return $.evolve({ menu: "", mode: action });
      const body =
        action === "share"
          ? "Demo: sharing would start here"
          : action === "v1"
            ? "Demo: version 1 would open here"
            : "Demo: version 2 is already shown";
      return next.send(ToastProvider, showToast({ body, uniqueID: action }));
    },
    Copied: ($, { status }) =>
      status === "idle"
        ? $.model
        : $.send(
            ToastProvider,
            showToast({
              body:
                status === "copied" ? "Copied" : "Could not copy the document",
              uniqueID: "copy",
            }),
          ),
    Edited: ($, { draft, revision }) => $.evolve({ draft, revision }),
    Sent: ($) =>
      $.evolve({ draft: emptyDraft }).send(
        ToastProvider,
        showToast({
          body: "Demo: your message would send here",
          uniqueID: "send",
        }),
      ),
    Demo: ($, { body }) =>
      $.send(ToastProvider, showToast({ body, uniqueID: body })),
  },
  view: (h, m) =>
    VStack(h, { height: "100%", width: "100%", gap: 0 })
      .attr("role", "main")
      .onMount(
        ReadPanelWidth().pipe(Mount.map((width) => Message.Resized({ width }))),
      )
      .children(
        VisuallyHidden(h, { as: "h1" }).children("Chat"),
        HStack(h, { height: "100%", gap: 0 })
          .onMount(
            HtmlMount.Size().pipe(
              Mount.map(({ width }) => Message.Screen({ width })),
            ),
          )
          .children(
            VStack(h, {
              height: "100%",
              paddingInlineEnd: m.panel && !m.mobile ? 2 : 0,
            })
              .style({ flex: "1", minWidth: "0" })
              .children(
                ChatLayout(
                  h,
                  { density: "spacious", composer: composer(h, m) },
                  conversation(h, Message.Show({ open: true })),
                ),
              ),
            m.panel &&
              !m.mobile && [
                ResizeHandle(h, {
                  key: "artifact",
                  label: "Resize artifact panel",
                  isReversed: true,
                  hasDivider: true,
                  pillPlacement: "start",
                  resizable: {
                    size: Math.min(m.width, m.limit),
                    minSize: 480,
                    maxSize: m.limit,
                  },
                  onEmit: {
                    Resized: ({ size }) => Message.Resized({ width: size }),
                    Committed: ({ size }) => Message.Committed({ width: size }),
                    Toggled: () => undefined,
                  },
                }),
                documentPanel(h, m),
              ],
          ),
        Dialog(
          h,
          {
            variant: "fullscreen",
            padding: 0,
            props: { open: m.dialog },
            onEmit: {
              RequestedOpen: () => undefined,
              RequestedClose: () => Message.Show({ open: false }),
              Settled: () => undefined,
            },
          },
          (dialog) =>
            Layout(h, {
              header: DialogHeader(h, dialog, {
                title: ARTIFACT_TITLE,
                subtitle: ARTIFACT_SUBTITLE,
                hasDivider: true,
                endContent: menu(h, m, "Document actions", actions),
              }),
              content: LayoutContent(h, { padding: 0 }).children(article(h)),
            }),
        ),
      ),
});
