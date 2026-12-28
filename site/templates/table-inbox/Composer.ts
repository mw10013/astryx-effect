import { BottomSheet } from "astryx-effect/BottomSheet.ts";
import { Button } from "astryx-effect/Button.ts";
import { type Glyph, svg } from "astryx-effect/glyph.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { IconButton } from "astryx-effect/IconButton.ts";
import { Layout, LayoutContent } from "astryx-effect/Layout.ts";
import { TextArea } from "astryx-effect/TextArea.ts";
import { TextInput } from "astryx-effect/TextInput.ts";
import { showToast, ToastProvider } from "astryx-effect/Toast.ts";
import { Tokenizer } from "astryx-effect/Tokenizer.ts";
import { Toolbar } from "astryx-effect/Toolbar.ts";
import { Tooltip } from "astryx-effect/Tooltip.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as Combobox from "effect/ui/kit/Combobox";
import * as KitDrawer from "effect/ui/kit/Drawer";
import * as UiSchema from "effect/ui/UiSchema";
import {
  Image as ImageSvg,
  Link as LinkSvg,
  Paperclip as PaperclipSvg,
  Send as SendSvg,
  Smile as SmileSvg,
  Trash2 as Trash2Svg,
  X as XSvg,
} from "lucide-static";

import { DirectionalIcon } from "./actions.ts";
import { type Conversation, CONVERSATIONS } from "./data.ts";

const Send = svg(SendSvg);
const Trash2 = svg(Trash2Svg);
const X = svg(XSvg);

/** Someone to write to: `value` is the address, `label` the name. */
type Person = typeof Combobox.ComboboxItem.Type;
const People = Schema.Array(Combobox.ComboboxItem);

export const Draft = Schema.Struct({
  /** The thread it replies to. */
  conversationId: Schema.NullOr(Schema.String),
  to: People,
  cc: People,
  bcc: People,
  /** Whether the user asked for the field, which stays once it empties. */
  hasCc: Schema.Boolean,
  hasBcc: Schema.Boolean,
  subject: Schema.String,
  body: Schema.String,
});
export type Draft = typeof Draft.Type;

export const EMPTY_DRAFT: Draft = {
  conversationId: null,
  to: [],
  cc: [],
  bcc: [],
  hasCc: false,
  hasBcc: false,
  subject: "",
  body: "",
};

/** The team's own addresses, which a reply never goes to. */
const OUR_DOMAIN = "@support.example";

/**
 * The reply to `conversation`: to its newest message's sender or, for a reply
 * to all, to every customer who wrote in it. It keeps what `draft` holds for
 * the same thread, and nothing of another's.
 */
export const replyTo = (
  draft: Draft,
  conversation: Conversation,
  isReplyAll: boolean,
): Draft => {
  const { id, sender, senderEmail, subject, replies = [] } = conversation;
  const customers = new Map([
    [senderEmail, sender],
    ...replies
      .filter((message) => !message.senderEmail.endsWith(OUR_DOMAIN))
      .map((message) => [message.senderEmail, message.sender] as const),
  ]);
  return {
    ...(draft.conversationId === id ? draft : EMPTY_DRAFT),
    conversationId: id,
    to: isReplyAll
      ? Array.from(customers, ([value, label]) => ({ value, label }))
      : [{ value: senderEmail, label: sender }],
    subject: subject.startsWith("Re:") ? subject : `Re: ${subject}`,
  };
};

const DIRECTORY: readonly Person[] = CONVERSATIONS.map(
  ({ senderEmail, sender }) => ({ value: senderEmail, label: sender }),
);

const PeopleField = Schema.Literals(["to", "cc", "bcc"]);
type PeopleField = typeof PeopleField.Type;

const FIELD_LABEL: Record<PeopleField, string> = {
  to: "Recipient",
  cc: "Cc",
  bcc: "Bcc",
};

/** The people a field offers, and "Create" for typed text that names none. */
const suggestions = (picked: readonly Person[], typed: string) => {
  const known = [
    ...DIRECTORY,
    ...picked.filter(
      ({ value }) => !DIRECTORY.some((person) => person.value === value),
    ),
  ];
  const text = typed.trim();
  const isKnown = known.some(
    ({ value, label }) =>
      value === text || label.toLowerCase() === text.toLowerCase(),
  );
  return text === "" || isKnown
    ? known
    : [...known, { value: text, label: `Create "${text}"` }];
};

const Tool = Schema.Literals(["attach", "link", "image", "emoji"]);
type Tool = typeof Tool.Type;

const TOOL: Record<Tool, { readonly label: string; readonly icon: Glyph }> = {
  attach: { label: "Attach files", icon: svg(PaperclipSvg) },
  link: { label: "Insert link", icon: svg(LinkSvg) },
  image: { label: "Insert image", icon: svg(ImageSvg) },
  emoji: { label: "Insert emoji", icon: svg(SmileSvg) },
};

const ComposerMessage = UiSchema.TaggedEnum({
  RequestedClose: { reason: KitDrawer.DrawerDismissReason },
  Picked: { field: PeopleField, value: Combobox.ComboboxValue },
  Typed: { field: PeopleField, text: Schema.String },
  PressedCc: {},
  PressedBcc: {},
  ChangedSubject: { subject: Schema.String },
  ChangedBody: { body: Schema.String },
  PressedSend: {},
  PressedTool: { tool: Tool },
  PressedDiscard: {},
});

const ComposerEvents = UiSchema.TaggedEnum({
  Changed: { draft: Draft },
  Closed: {},
  Discarded: {},
});

/**
 * The compose sheet. It is not modal, so the inbox behind it can be read and
 * used while writing, and only Escape and its buttons close it.
 */
export const Composer = Html.component({
  name: "TableInboxComposer",
  props: Schema.Struct({ isOpen: Schema.Boolean, draft: Draft }),
  model: Schema.Struct({
    typed: Schema.Struct({
      to: Schema.String,
      cc: Schema.String,
      bcc: Schema.String,
    }),
  }),
  message: ComposerMessage,
  events: ComposerEvents,
}).make({
  init: () => ({ typed: { to: "", cc: "", bcc: "" } }),
  update: ($, message) => {
    const { draft } = $.props;
    const change = (changes: Partial<Draft>) =>
      $.emit(ComposerEvents.Changed({ draft: { ...draft, ...changes } }));
    return ComposerMessage.match(message, {
      RequestedClose: ({ reason }) =>
        reason === "escape-key" ||
        reason === "close-watcher" ||
        reason === "close-press"
          ? $.emit(ComposerEvents.Closed())
          : $.model,
      Picked: ({ field, value }) => {
        const known = [...DIRECTORY, ...draft[field]];
        return change({
          [field]: [value ?? []].flat().map(
            (address) =>
              known.find((person) => person.value === address) ?? {
                value: address,
                label: address,
              },
          ),
        });
      },
      Typed: ({ field, text }) =>
        $.evolve({ typed: (typed) => ({ ...typed, [field]: text }) }),
      PressedCc: () => change({ hasCc: true }),
      PressedBcc: () => change({ hasBcc: true }),
      ChangedSubject: ({ subject }) => change({ subject }),
      ChangedBody: ({ body }) => change({ body }),
      // Demo only: replace this toast with the call that sends the message.
      PressedSend: () =>
        $.send(
          ToastProvider,
          showToast({
            body: "Demo: the message would send here",
            uniqueID: "compose-send",
          }),
        ),
      // Demo only: replace this toast with an editor's own command.
      PressedTool: ({ tool }) =>
        $.send(
          ToastProvider,
          showToast({
            body: `Demo: ${TOOL[tool].label} would open here`,
            uniqueID: `compose-${tool}`,
          }),
        ),
      PressedDiscard: () => $.emit(ComposerEvents.Discarded()),
    });
  },
  view: (h, { typed }) => {
    const { isOpen, draft } = h.props;

    const people = (field: PeopleField) =>
      Tokenizer(h, {
        key: field,
        label: FIELD_LABEL[field],
        isLabelHidden: true,
        hasAutoFocus: field === "to",
        endContent: field === "to" && [
          !draft.hasCc &&
            Button(h, {
              label: "Cc",
              variant: "ghost",
              size: "sm",
              onPress: ComposerMessage.PressedCc(),
            }),
          !draft.hasBcc &&
            Button(h, {
              label: "Bcc",
              variant: "ghost",
              size: "sm",
              onPress: ComposerMessage.PressedBcc(),
            }),
        ],
        props: {
          items: suggestions(draft[field], typed[field]),
          value: draft[field].map(({ value }) => value),
          placeholder: FIELD_LABEL[field],
          openOnInputClick: false,
        },
        onEmit: {
          Picked: ({ value }) => ComposerMessage.Picked({ field, value }),
          RequestedInputValue: ({ inputValue }) =>
            ComposerMessage.Typed({ field, text: inputValue }),
        },
      });

    return BottomSheet(
      h,
      {
        label: "New message",
        height: "hug",
        padding: 0,
        props: { open: isOpen, modal: false, disablePointerDismissal: true },
        onEmit: {
          RequestedOpen: () => undefined,
          RequestedClose: ({ reason }) =>
            ComposerMessage.RequestedClose({ reason }),
          Settled: () => undefined,
          Snapped: () => undefined,
        },
      },
      (sheet) =>
        Layout(h, {
          height: "auto",
          padding: 4,
          header: Toolbar(h, {
            key: "composer-header",
            label: "Message",
            props: { items: [{ value: "close" }] },
            startContent: () =>
              Heading(h, { level: 2 }).children("New message"),
            endContent: (toolbar) =>
              Tooltip(h, {
                key: "composer-close",
                content: "Close",
                view: (tooltip) =>
                  IconButton(h, {
                    label: "Close composer",
                    variant: "ghost",
                    icon: Icon(h, { icon: X, size: "sm" }),
                    tooltip: tooltip.trigger,
                    element: sheet.close(
                      toolbar.button({ element: h.button, value: "close" }),
                    ),
                  }),
              }),
          }),
          content: LayoutContent(h, { padding: 3 }).children(
            VStack(h, { gap: 2 }).children(
              people("to"),
              draft.hasCc && people("cc"),
              draft.hasBcc && people("bcc"),
              TextInput(h, {
                key: "subject",
                label: "Subject",
                isLabelHidden: true,
                placeholder: "Subject",
                props: { value: draft.subject },
                onUpdate: ({ value }) =>
                  ComposerMessage.ChangedSubject({ subject: value }),
              }),
              TextArea(h, {
                key: "body",
                label: "Message",
                isLabelHidden: true,
                placeholder: "Write your message…",
                rows: 8,
                width: "100%",
                props: { value: draft.body },
                onUpdate: ({ value }) =>
                  ComposerMessage.ChangedBody({ body: value }),
              }),
            ),
          ),
          footer: Toolbar(h, {
            key: "composer-actions",
            label: "Message actions",
            dividers: ["top"],
            props: {
              items: ["send", ...Tool.literals, "discard"].map((value) => ({
                value,
              })),
            },
            startContent: (toolbar) => [
              Button(h, {
                label: "Send",
                variant: "primary",
                icon: DirectionalIcon(h, Send),
                element: toolbar.button({
                  element: h.button.on("click", ComposerMessage.PressedSend()),
                  value: "send",
                }),
              }),
              ...Tool.literals.map((tool) =>
                Tooltip(h, {
                  key: `composer-${tool}`,
                  content: TOOL[tool].label,
                  view: (tooltip) =>
                    IconButton(h, {
                      label: TOOL[tool].label,
                      variant: "ghost",
                      icon: Icon(h, { icon: TOOL[tool].icon, size: "sm" }),
                      tooltip: tooltip.trigger,
                      element: toolbar.button({
                        element: h.button.on(
                          "click",
                          ComposerMessage.PressedTool({ tool }),
                        ),
                        value: tool,
                      }),
                    }),
                }),
              ),
            ],
            endContent: (toolbar) =>
              Tooltip(h, {
                key: "composer-discard",
                content: "Discard draft",
                view: (tooltip) =>
                  IconButton(h, {
                    label: "Discard draft",
                    variant: "ghost",
                    icon: Icon(h, { icon: Trash2, size: "sm" }),
                    tooltip: tooltip.trigger,
                    element: toolbar.button({
                      element: h.button.on(
                        "click",
                        ComposerMessage.PressedDiscard(),
                      ),
                      value: "discard",
                    }),
                  }),
              }),
          }),
        }),
    );
  },
});
