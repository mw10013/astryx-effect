// Copyright (c) Meta Platforms, Inc. and affiliates.
// Prompts and fixtures from Astryx 0.7.35 templates/pages/ai-chat-landing/page.tsx.

import {
  append,
  ChatComposer,
  ChatDraft,
  type ChatSuggestion,
  ChatSuggestions,
  emptyDraft,
  FocusChatComposer,
  fromSegments,
  InsertIntoChatComposer,
  textSegment,
  tokenSegment,
  WriteToChatComposer,
} from "astryx-effect/ChatComposer.ts";
import { ChatComposerDrawer } from "astryx-effect/ChatComposerDrawer.ts";
import {
  ChatDictationButton,
  ChatWords,
} from "astryx-effect/ChatDictationButton.ts";
import { ClickableCard } from "astryx-effect/ClickableCard.ts";
import { DropdownMenu } from "astryx-effect/DropdownMenu.ts";
import { type Glyph, svg } from "astryx-effect/glyph.ts";
import { Grid } from "astryx-effect/Grid.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { Layout, LayoutContent } from "astryx-effect/Layout.ts";
import { Text } from "astryx-effect/Text.ts";
import { showToast, ToastProvider } from "astryx-effect/Toast.ts";
import { ToggleButtonGroup } from "astryx-effect/ToggleButtonGroup.ts";
import { Token } from "astryx-effect/Token.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import {
  AtSign,
  Clock as ClockIcon,
  Code as CodeIcon,
  SquarePen as ComposeIcon,
  Lightbulb as LightbulbIcon,
  Lock as LockIcon,
  Search as SearchIcon,
  Settings,
  Sparkles as SparklesIcon,
} from "lucide-static";
const CATEGORY_SUGGESTIONS: Record<
  string,
  { heading: string; body: string; prompt: string }[]
> = {
  writing: [
    {
      heading: "Draft a professional email",
      body: "Compose a clear, polished email for any audience",
      prompt: "Help me draft a professional email",
    },
    {
      heading: "Improve my writing",
      body: "Enhance the clarity, tone, and flow of my text",
      prompt: "Review and improve the following text:",
    },
    {
      heading: "Create a project proposal",
      body: "Write a proposal with goals, timeline, and deliverables",
      prompt: "Help me write a project proposal for",
    },
    {
      heading: "Summarize a document",
      body: "Condense a long document into key takeaways",
      prompt: "Summarize the following document into key points:",
    },
  ],
  coding: [
    {
      heading: "Debug my code",
      body: "Find and fix issues in a code snippet",
      prompt: "Help me debug the following code:",
    },
    {
      heading: "Write a function",
      body: "Generate a well-typed function with error handling",
      prompt: "Write a function that",
    },
    {
      heading: "Explain this code",
      body: "Break down complex code into understandable pieces",
      prompt: "Explain what the following code does:",
    },
    {
      heading: "Review my pull request",
      body: "Check for bugs, performance, and best practices",
      prompt: "Review this code for bugs and improvements:",
    },
  ],
  research: [
    {
      heading: "Compare options",
      body: "Analyze pros and cons of different approaches",
      prompt: "Compare the pros and cons of",
    },
    {
      heading: "Explain a concept",
      body: "Break down a complex topic in simple terms",
      prompt: "Explain the concept of",
    },
    {
      heading: "Find best practices",
      body: "Research standards and recommended approaches",
      prompt: "What are the best practices for",
    },
    {
      heading: "Summarize findings",
      body: "Compile research into a structured overview",
      prompt: "Summarize the key findings on",
    },
  ],
  creative: [
    {
      heading: "Brainstorm ideas",
      body: "Generate creative concepts for a project",
      prompt: "Brainstorm ideas for",
    },
    {
      heading: "Write a story",
      body: "Create an engaging narrative with characters",
      prompt: "Write a short story about",
    },
    {
      heading: "Design a concept",
      body: "Explore product or visual design ideas",
      prompt: "Help me design a concept for",
    },
    {
      heading: "Create a tagline",
      body: "Craft a memorable phrase for a brand or product",
      prompt: "Create a catchy tagline for",
    },
  ],
};

const CATEGORIES = [
  { key: "writing", label: "Writing", icon: ComposeIcon },
  { key: "coding", label: "Coding", icon: CodeIcon },
  { key: "research", label: "Research", icon: SearchIcon },
  { key: "creative", label: "Creative", icon: LightbulbIcon },
] as const;

const MODE_OPTIONS = [
  { key: "auto", label: "Auto", icon: SparklesIcon },
  ...CATEGORIES,
  { key: "sensitive", label: "Sensitive", icon: LockIcon },
  { key: "deep", label: "Deep Mode", icon: ClockIcon },
] as const;

const TOKEN_MODES: Record<string, string> = {
  sensitive: "/sensitive",
  deep: "/deep-mode",
};

const MENTION_ITEMS = [
  {
    id: "cindy",
    label: "Cindy Zhang",
    auxiliaryData: { role: "Design Systems" },
  },
  { id: "alex", label: "Alex Johnson", auxiliaryData: { role: "Frontend" } },
  { id: "sam", label: "Sam Rivera", auxiliaryData: { role: "Backend" } },
  { id: "jordan", label: "Jordan Lee", auxiliaryData: { role: "Product" } },
  { id: "taylor", label: "Taylor Kim", auxiliaryData: { role: "Design" } },
  {
    id: "morgan",
    label: "Morgan Chen",
    auxiliaryData: { role: "Infrastructure" },
  },
];

const COMMAND_ITEMS = [
  {
    id: "summarize",
    label: "summarize",
    auxiliaryData: { description: "Summarize the conversation" },
  },
  {
    id: "translate",
    label: "translate",
    auxiliaryData: { description: "Translate text to another language" },
  },
  {
    id: "search",
    label: "search",
    auxiliaryData: { description: "Search the web or documents" },
  },
  {
    id: "code",
    label: "code",
    auxiliaryData: { description: "Generate or explain code" },
  },
  {
    id: "help",
    label: "help",
    auxiliaryData: { description: "Show available commands" },
  },
];
const people = MENTION_ITEMS.map(({ id, label, auxiliaryData }) => ({
  value: id,
  label,
  description: auxiliaryData.role,
}));
const references: readonly ChatSuggestion[] = people.map(
  ({ value, label, description }) => ({
    id: value,
    label,
    group: description,
    insertion: { value: `@${value}`, label, variant: "blue" },
  }),
);
const commands: readonly ChatSuggestion[] = COMMAND_ITEMS.map(
  ({ id, label, auxiliaryData }) => ({
    id,
    label,
    group: auxiliaryData.description,
    insertion: { value: `/${id}`, label: `/${id}`, variant: "yellow" },
  }),
);
const modes = MODE_OPTIONS.map(({ key, label, icon }) => ({
  value: key,
  label,
  icon: svg(icon),
}));
const settings = [
  {
    value: "preferences",
    label: "Preferences",
    body: "Demo: preferences would open here",
  },
  {
    value: "shortcuts",
    label: "Keyboard shortcuts",
    body: "Demo: the keyboard shortcuts would open here",
  },
  {
    value: "about",
    label: "About",
    body: "Demo: details about the assistant would open here",
  },
];
const editor = Html.ref("AiChatLanding.editor", "div");
const Model = Schema.Struct({
  mode: Schema.String,
  menu: Schema.String,
  category: Schema.Array(Schema.String),
  draft: ChatDraft,
  revision: Schema.Number,
  files: Schema.Array(Schema.String),
  problem: Schema.UndefinedOr(Schema.String),
  suggestions: Schema.UndefinedOr(ChatSuggestions),
});
type Model = typeof Model.Type;
const Message = UiSchema.TaggedEnum({
  Menu: { name: Schema.String },
  Picked: { value: Schema.String },
  Toggled: { value: Schema.Array(Schema.String) },
  Prompt: { prompt: Schema.String },
  Edited: { draft: ChatDraft, revision: Schema.Number },
  Submitted: {},
  Started: {},
  Dictated: { words: ChatWords },
  Failed: { message: Schema.String },
  Added: { files: Schema.Array(Schema.String) },
  Removed: { name: Schema.String },
  Queried: {
    query: Schema.String,
    id: Schema.Number,
    character: Schema.String,
  },
});
type H = Html.H<typeof Message.Type>;
const menu = (
  h: H,
  m: Model,
  label: string,
  source: string,
  items: readonly {
    label: string;
    value: string;
    description?: string;
    icon?: Glyph;
  }[],
) =>
  DropdownMenu(h, {
    key: label,
    menuWidth: items === people ? 240 : 200,
    props: { open: m.menu === label, items },
    items: items.flatMap(({ value, description, icon }) => [
      ...(value === "sensitive" ? [{ type: "divider" as const }] : []),
      { value, description, icon },
    ]),
    onEmit: {
      RequestedOpen: () => Message.Menu({ name: label }),
      RequestedClose: () => Message.Menu({ name: "" }),
      Picked: ({ value }) => Message.Picked({ value }),
      Highlighted: () => undefined,
      RequestedQuery: () => undefined,
      Settled: () => undefined,
    },
    button: {
      label,
      size: items === people ? "sm" : "md",
      variant: "ghost",
      isIconOnly: items === people,
      icon: Icon(h, { icon: svg(source), size: "sm" }),
    },
  });
const composer = (h: H, m: Model) => {
  const mode =
    MODE_OPTIONS.find((option) => option.key === m.mode) ?? MODE_OPTIONS[0];
  return ChatComposer(h, {
    editorRef: editor,
    status:
      m.problem === undefined
        ? undefined
        : { type: "error", message: m.problem },
    sendActions: ChatDictationButton(h, {
      key: "dictation",
      isHiddenWhenUnsupported: false,
      onEmit: {
        Started: () => Message.Started(),
        Dictated: ({ words }) => Message.Dictated({ words }),
        ChangedSpeaking: () => undefined,
        Failed: ({ message }) => Message.Failed({ message }),
        Ended: () => undefined,
      },
    }),
    label: "Ask anything",
    placeholder: "Ask anything",
    props: {
      draft: m.draft,
      revision: m.revision,
      suggestions: m.suggestions,
      triggers: [
        { character: "@", label: "People", hasMultiWordQuery: true },
        { character: "/", label: "Commands" },
      ],
    },
    onEmit: {
      Edited: ({ draft, revision }) => Message.Edited({ draft, revision }),
      Submitted: () => Message.Submitted(),
      AddedFiles: ({ files }) =>
        Message.Added({ files: files.map((file) => file.name) }),
      Queried: ({ character, query, id }) =>
        Message.Queried({ character, query, id }),
      Stopped: () => undefined,
      RejectedFiles: () => undefined,
      PastedText: () => undefined,
      AcceptedSuggestion: () => undefined,
    },
    drawer:
      m.files.length > 0 &&
      ChatComposerDrawer(
        h,
        { key: "files", count: m.files.length, label: "Attachments" },
        m.files.map((name) =>
          Token(h, { label: name, onRemove: Message.Removed({ name }) }).key(
            name,
          ),
        ),
      ),
    headerActions: menu(h, m, "Reference", AtSign, people),
    footerActions: () => [
      menu(h, m, mode.label, mode.icon, modes),
      menu(h, m, "Settings", Settings, settings),
    ],
  });
};
export const AiChatLanding = Html.component({
  name: "AiChatLanding",
  model: Model,
  message: Message,
  restore: false,
}).make({
  init: () => ({
    mode: "auto",
    menu: "",
    category: [],
    draft: emptyDraft,
    revision: 0,
    problem: undefined,
    suggestions: undefined,
    files: [
      "project_brief.pdf",
      "wireframes_v2.fig",
      "api_spec.yaml",
      "user_research.csv",
      "brand_guidelines.pdf",
    ],
  }),
  update: {
    Menu: ($, { name }) => $.evolve({ menu: name }),
    Picked: ($, { value }) => {
      const next = $.evolve({ menu: "" });
      const setting = settings.find((option) => option.value === value);
      if (setting)
        return next.send(
          ToastProvider,
          showToast({ uniqueID: value, body: setting.body }),
        );
      const person = people.find((item) => item.value === value);
      if (person) {
        const { draft, revision } = $.model;
        const mention = tokenSegment({
          id: `reference-${String(revision)}-${String(draft.segments.length)}`,
          value: `@${person.value}`,
          label: person.label,
          variant: "blue",
        });
        return $.evolve({
          menu: "",
          draft: append(
            draft,
            fromSegments([textSegment(" "), mention, textSegment(" ")]),
          ),
        }).run(FocusChatComposer.make({ ref: editor }));
      }
      const token = TOKEN_MODES[value];
      if (token)
        return next.run(
          InsertIntoChatComposer.make({
            ref: editor,
            insertion: { value: token, label: token, variant: "orange" },
          }),
        );
      return $.evolve({ mode: value, menu: "" });
    },
    Toggled: ($, { value }) => $.evolve({ category: value }),
    Prompt: ($, { prompt }) =>
      $.evolve({
        mode: $.model.category[0] ?? "auto",
        draft: emptyDraft,
      }).run(InsertIntoChatComposer.make({ ref: editor, insertion: prompt })),
    Started: ($) => $.evolve({ problem: undefined }),
    Dictated: ($, { words }) =>
      $.run(WriteToChatComposer.make({ ref: editor, words })),
    Failed: ($, { message }) => $.evolve({ problem: message }),
    Edited: ($, { draft, revision }) => $.evolve({ draft, revision }),
    Submitted: ($) =>
      $.evolve({ draft: emptyDraft }).send(
        ToastProvider,
        showToast({
          uniqueID: "send",
          body: "Demo: the message would be sent here",
        }),
      ),
    Added: ($, { files }) =>
      $.evolve({ files: [...new Set([...$.model.files, ...files])] }),
    Removed: ($, { name }) =>
      $.evolve({ files: $.model.files.filter((file) => file !== name) }),
    Queried: ($, { character, query, id }) =>
      $.evolve({
        suggestions: {
          id,
          items: (character === "@" ? references : commands).filter((item) =>
            item.label.toLowerCase().includes(query.toLowerCase()),
          ),
        },
      }),
  },
  view: (h, m) =>
    Layout(h, {
      height: "fill",
      contentWidth: 720,
      padding: 6,
      content: LayoutContent(h, { role: "main" }).children(
        VStack(h, { gap: 8, vAlign: "center" })
          .style({ minHeight: "100%" })
          .children(
            VStack(h, { gap: 1 }).children(
              HStack(h, { gap: 2, vAlign: "center" }).children(
                Icon(h, {
                  icon: svg(SparklesIcon),
                  size: "md",
                  color: "accent",
                }),
                Text(h, { type: "large", as: "h2" }).children("Hi, Andrew"),
              ),
              Text(h, { type: "display-2", as: "h1" }).children(
                "Where should we start?",
              ),
            ),
            composer(h, m),
            VStack(h, { gap: 6, paddingInline: 3 }).children(
              ToggleButtonGroup(
                h,
                {
                  label: "Category",
                  props: { value: m.category },
                  size: "lg",
                  onEmit: {
                    Toggled: ({ value }) => Message.Toggled({ value }),
                  },
                },
                CATEGORIES.map(({ key, label, icon }) => ({
                  value: key,
                  label,
                  icon: Icon(h, { icon: svg(icon), size: "sm" }),
                })),
              ),
              m.category[0] &&
                Grid(h, { columns: { minWidth: 280 }, gap: 3 }).children(
                  CATEGORY_SUGGESTIONS[m.category[0]]?.map(
                    ({ heading, body, prompt }) =>
                      ClickableCard(
                        h,
                        {
                          label: heading,
                          variant: "muted",
                          padding: 3,
                          onPress: Message.Prompt({ prompt }),
                        },
                        VStack(h, { gap: 0.5 }).children(
                          Heading(h, { level: 4 }).children(heading),
                          Text(h, {
                            type: "body",
                            color: "secondary",
                            size: "xsm",
                          }).children(body),
                        ),
                      ),
                  ),
                ),
            ),
          ),
      ),
    }),
});
