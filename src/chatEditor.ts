/**
 * The behavior of `ChatComposerInput` and `ChatComposer`, which draw it: the
 * editor, its suggestions, a token's card, and the send and stop buttons.
 *
 * One mount owns the editor's content (`chatEditorSession`); a revision ties each
 * edit to the app's answer.
 */

import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Predicate from "effect/Predicate";
import * as Queue from "effect/Queue";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Command from "effect/ui/Command";
import * as Component from "effect/ui/Component";
import * as Html from "effect/ui/html/Html";
import * as HtmlCommand from "effect/ui/html/HtmlCommand";
import * as Dismissal from "effect/ui/kit/Dismissal";
import * as KitFileDrop from "effect/ui/kit/FileDrop";
import * as ListNavigation from "effect/ui/kit/ListNavigation";
import * as KitPopover from "effect/ui/kit/Popover";
import * as Positioning from "effect/ui/kit/Positioning";
import * as Mount from "effect/ui/Mount";
import * as Renderer from "effect/ui/Renderer";
import * as UiSchema from "effect/ui/UiSchema";

import { ChatDraft, isEmpty, serialize, tokenOffset } from "./chatDraft.ts";
import type { ChipLook } from "./chatEditorDom.ts";
import { ChatEditorSession } from "./chatEditorSession.ts";
import { sortFiles } from "./chatFiles.ts";
import { ChatInsertion } from "./chatInsertion.ts";
import type { ChatToken } from "./chatToken.ts";
import { ChatTrigger } from "./chatTriggers.ts";
import { ChatWords } from "./chatWords.ts";
import { layerGutter } from "./internal.ts";
import { scopeReads } from "./scope.ts";

export const ChatSuggestion = Schema.Struct({
  id: Schema.String,
  label: Schema.String,
  /** Neighboring rows with the same one show under it as a heading. */
  group: Schema.optional(Schema.String),
  /** What goes in the draft in place of the trigger and the query. */
  insertion: ChatInsertion,
});
export type ChatSuggestion = typeof ChatSuggestion.Type;

export const ChatSuggestions = Schema.Struct({
  /** The `id` of the `Queried` event these answer. */
  id: Schema.Number,
  items: Schema.Array(ChatSuggestion),
});
export type ChatSuggestions = typeof ChatSuggestions.Type;

type LookOf = (token: ChatToken) => ChipLook;

const LookOf = Schema.declare((value): value is LookOf =>
  Predicate.isFunction(value),
);

export const chatEditorFields = {
  draft: ChatDraft,
  /** The `revision` of the last `Edited` event the app took; `0` at first. */
  revision: Schema.Number,
  isDisabled: Schema.optional(Schema.Boolean),
  /** What opens suggestions, each with a `Queried` event. */
  triggers: Schema.optional(Schema.Array(ChatTrigger)),
  /**
   * The app's answer to a `Queried`. Rows for an earlier query stay, not
   * selectable, until the last one is answered.
   */
  suggestions: Schema.optional(ChatSuggestions),
  /**
   * Whether Enter sends, `always` by default; Control or Command with Enter
   * does either way. `never` suits a page for phones, whose keyboards have no Shift+Enter.
   */
  submitOnEnter: Schema.optional(Schema.Literals(["always", "never"])),
  /** Whether the arrow keys bring sent messages back; `true` by default. */
  hasHistory: Schema.optional(Schema.Boolean),
  /**
   * What a paste longer than `longPasteLength` becomes: a `token` that opens to
   * the text, by default, plain `text`, or a `PastedText` event.
   */
  longPaste: Schema.optional(Schema.Literals(["token", "text", "event"])),
  /** `200` by default. */
  longPasteLength: Schema.optional(Schema.Number),
  /** The files taken, as a file input's: `.csv`, `image/png` or `image/*`. */
  acceptedFiles: Schema.optional(Schema.Array(Schema.String)),
  /** The size of the largest file taken, such as `ByteSize.mebibytes(5)`. */
  maxFileSize: Schema.optional(Schema.ByteSize),
};

/** Astryx's `useChatPasteAsToken` turns longer pastes into tokens. */
const LONG_PASTE = 200;

export const ChatEditorEvents = UiSchema.TaggedEnum({
  /** Store both; to refuse the edit, store the `revision` alone. */
  Edited: { draft: ChatDraft, revision: Schema.Number },
  /** `text` is the draft's, trimmed. The app clears the draft. */
  Submitted: { draft: ChatDraft, text: Schema.String },
  Stopped: {},
  /** Files pasted, dropped or picked. */
  AddedFiles: { files: Schema.Array(Schema.File) },
  /** Files that `acceptedFiles` or `maxFileSize` keeps out. */
  RejectedFiles: {
    files: Schema.Array(Schema.File),
    reason: Schema.Literals(["invalid-type", "file-too-large"]),
  },
  /** A long paste, with `longPaste: "event"`. */
  PastedText: { text: Schema.String },
  Queried: {
    character: Schema.String,
    query: Schema.String,
    id: Schema.Number,
  },
  AcceptedSuggestion: { character: Schema.String, id: Schema.String },
});

const Match = Schema.Struct({
  character: Schema.String,
  query: Schema.String,
});

const EditorReport = UiSchema.TaggedEnum({
  Ready: {},
  Edited: { draft: ChatDraft, revision: Schema.Number },
  Submitted: { draft: ChatDraft },
  Matched: { match: Schema.NullOr(Match) },
  PressedKey: { action: Schema.Literals(["accept", "next", "previous"]) },
  OpenedToken: { id: Schema.String },
  AddedFiles: { files: Schema.Array(Schema.File) },
  PastedText: { text: Schema.String },
});
type EditorReport = typeof EditorReport.Type;

interface Running {
  readonly ready: Deferred.Deferred<ChatEditorSession>;
  session?: ChatEditorSession;
}

const editors = new WeakMap<Element, Running>();

const runningIn = (editor: Element): Running => {
  const known = editors.get(editor);
  if (known !== undefined) return known;
  const running = { ready: Deferred.makeUnsafe<ChatEditorSession>() };
  editors.set(editor, running);
  return running;
};

const RunEditor = Mount.makeStream(
  "ChatEditor.Run",
  {
    args: {
      draft: ChatDraft,
      revision: Schema.Number,
      isDisabled: Schema.Boolean,
      triggers: Schema.Array(ChatTrigger),
      answered: Schema.UndefinedOr(
        Schema.Struct({ ...Match.fields, rows: Schema.Number }),
      ),
      submitOnEnter: Schema.Literals(["always", "never"]),
      hasHistory: Schema.Boolean,
      longPaste: Schema.Literals(["token", "text", "event"]),
      longPasteLength: Schema.Number,
      openableTokens: Schema.Literals(["pasted", "all"]),
      suggestionsAnchorId: Schema.String,
      chipIdPrefix: Schema.String,
      lookOf: LookOf,
      answeredSends: Schema.Number,
    },
  },
  (editor: HTMLElement, args, changes) =>
    Stream.callback<EditorReport>((queue) =>
      Effect.gen(function* () {
        const send = (report: EditorReport) => {
          Queue.offerUnsafe(queue, report);
        };
        const session = yield* Effect.acquireRelease(
          Effect.sync(
            () =>
              new ChatEditorSession(editor, args, {
                edited: (draft, revision) => {
                  send(EditorReport.Edited({ draft, revision }));
                },
                submitted: (draft) => {
                  send(EditorReport.Submitted({ draft }));
                },
                matched: (match) => {
                  send(EditorReport.Matched({ match }));
                },
                pressed: (action) => {
                  send(EditorReport.PressedKey({ action }));
                },
                openedToken: (id) => {
                  send(EditorReport.OpenedToken({ id }));
                },
                pastedFiles: (files) => {
                  send(EditorReport.AddedFiles({ files }));
                },
                pastedText: (text) => {
                  send(EditorReport.PastedText({ text }));
                },
              }),
          ),
          (running) =>
            Effect.sync(() => {
              editors.delete(editor);
              running.dispose();
            }),
        );
        const running = runningIn(editor);
        running.session = session;
        yield* Deferred.succeed(running.ready, session);
        send(EditorReport.Ready());
        yield* Stream.runForEach(changes, (next) =>
          Effect.sync(() => {
            session.update(next);
          }),
        );
      }),
    ),
);

/** Waits for the editor's mount, which comes after the render `lookup` awaits. */
const withSession = (
  ref: typeof Renderer.Ref.Type,
  run: (session: ChatEditorSession) => void,
) =>
  Effect.gen(function* () {
    const refs = yield* Renderer.Refs;
    const editor = yield* refs.lookup(ref);
    if (Option.isNone(editor)) return Component.noop;
    run(yield* Deferred.await(runningIn(editor.value as Element).ready));
    return Component.noop;
  });

/** Focuses the composer whose `editorRef` is `ref`, with its last caret. */
export const FocusChatComposer = Command.make(
  "ChatEditor.Focus",
  { args: { ref: Renderer.Ref } },
  ({ ref }) =>
    withSession(ref, (session) => {
      session.focus();
    }),
);

/**
 * Puts text or a token at the caret of the composer whose `editorRef` is `ref`,
 * in place of what is selected, and focuses it.
 */
export const InsertIntoChatComposer = Command.make(
  "ChatEditor.Insert",
  { args: { ref: Renderer.Ref, insertion: ChatInsertion } },
  ({ ref, insertion }) =>
    withSession(ref, (session) => {
      session.insert(insertion);
    }),
);

/**
 * Writes a `Dictated` event's words at the caret of the composer whose
 * `editorRef` is `ref`, without moving focus. Once the person edits an utterance
 * or sends it, or the app changes the draft, the rest of it is ignored.
 */
export const WriteToChatComposer = Command.make(
  "ChatEditor.Write",
  { args: { ref: Renderer.Ref, words: ChatWords }, mode: "queue" },
  ({ ref, words }) =>
    withSession(ref, (session) => {
      session.dictate(words);
    }),
);

const Submit = Command.make(
  "ChatEditor.Submit",
  { args: { ref: Renderer.Ref } },
  ({ ref }) =>
    withSession(ref, (session) => {
      session.submit();
    }),
);

const Accept = Command.make(
  "ChatEditor.Accept",
  { args: { ref: Renderer.Ref, insertion: ChatInsertion, ...Match.fields } },
  ({ ref, insertion, character, query }) =>
    withSession(ref, (session) => {
      session.accept(insertion, character, query);
    }),
);

const DismissSuggestions = Command.make(
  "ChatEditor.DismissSuggestions",
  { args: { ref: Renderer.Ref } },
  ({ ref }) =>
    withSession(ref, (session) => {
      session.dismissSuggestions();
    }),
);

const ExpandToken = Command.make(
  "ChatEditor.ExpandToken",
  { args: { ref: Renderer.Ref, id: Schema.String } },
  ({ ref, id }) =>
    withSession(ref, (session) => {
      session.expandToken(id);
    }),
);

const PRESSABLE =
  "a, button, input, select, textarea, label, summary, [contenteditable], [role], [tabindex]";

/**
 * Focuses the editor for a press on a blank part of the frame. It reports
 * keyboard focus itself, since `:focus-visible` matches an editable element
 * after a mouse press too.
 */
const FocusFromFrame = Mount.makeStream(
  "ChatEditor.FocusFromFrame",
  { args: { editorId: Schema.String } },
  (frame: HTMLElement, { editorId }) =>
    Stream.callback<boolean>((queue) =>
      Effect.acquireRelease(
        Effect.sync(() => {
          const controller = new AbortController();
          const { signal } = controller;
          const page = frame.ownerDocument;
          let isKeyboard = false;
          const say = (hasKeyboardFocus: boolean) => {
            Queue.offerUnsafe(queue, hasKeyboardFocus);
          };
          page.addEventListener(
            "keydown",
            () => {
              isKeyboard = true;
            },
            { signal },
          );
          page.addEventListener(
            "pointerdown",
            () => {
              isKeyboard = false;
            },
            { signal },
          );
          frame.addEventListener(
            "pointerdown",
            () => {
              say(false);
            },
            { signal },
          );
          frame.addEventListener(
            "focusin",
            ({ target }) => {
              say(
                isKeyboard &&
                  target instanceof Element &&
                  target.id === editorId,
              );
            },
            { signal },
          );
          frame.addEventListener(
            "focusout",
            () => {
              say(false);
            },
            { signal },
          );
          frame.addEventListener(
            "click",
            ({ target }) => {
              const pressed =
                target instanceof Element ? target.closest(PRESSABLE) : null;
              const editor = page.querySelector(`[id="${editorId}"]`);
              if (
                editor !== null &&
                (pressed === null || !frame.contains(pressed))
              )
                editors.get(editor)?.session?.focus();
            },
            { signal },
          );
          return controller;
        }),
        (controller) =>
          Effect.sync(() => {
            controller.abort();
          }),
      ),
    ),
);

const LOADING_ROW_DELAY = "150 millis";

const ChatEditorMessage = UiSchema.TaggedEnum({
  Reported: { report: EditorReport },
  WaitedForAnswer: { id: Schema.Number },
  PressedOption: { index: Schema.Number },
  HoveredOption: { index: Schema.Number },
  DismissedSuggestions: {},
  MovedFocus: { isKeyboard: Schema.Boolean },
  PressedSend: {},
  PressedStop: {},
  PickedFiles: { files: Schema.Array(Schema.File) },
  RejectedFiles: {
    files: Schema.Array(Schema.File),
    reason: KitFileDrop.FileDropRejectReason,
  },
  ClosedToken: {},
  PressedExpand: {},
});

const WaitForAnswer = Command.make(
  "ChatEditor.WaitForAnswer",
  { args: { id: Schema.Number }, mode: "switch" },
  ({ id }) =>
    Effect.as(
      Effect.sleep(LOADING_ROW_DELAY),
      ChatEditorMessage.WaitedForAnswer({ id }),
    ),
);

const Editor = Html.ref("AstryxChatEditor.editor", "div");
const OptionRow = Html.ref("AstryxChatEditor.option", "div");

const ChatEditorModel = Schema.Struct({
  isReady: Schema.Boolean,
  match: Schema.NullOr(
    Schema.Struct({
      ...Match.fields,
      id: Schema.Number,
      /** The first query since the suggestions opened. */
      firstId: Schema.Number,
    }),
  ),
  lastId: Schema.Number,
  isSlow: Schema.Boolean,
  active: Schema.Number,
  openToken: Schema.NullOr(Schema.String),
  hasKeyboardFocus: Schema.Boolean,
  sends: Schema.Number,
});
type Model = typeof ChatEditorModel.Type;

const ChatEditorProps = Schema.Struct({
  ...chatEditorFields,
  lookOf: LookOf,
  openableTokens: Schema.Literals(["pasted", "all"]),
});
type Props = typeof ChatEditorProps.Type;

const suggestionsOf = (props: Props, { match, isSlow }: Model) => {
  const trigger = props.triggers?.find(
    ({ character }) => character === match?.character,
  );
  if (match === null || trigger === undefined || props.isDisabled === true)
    return undefined;
  const { suggestions } = props;
  const isAnswered = suggestions?.id === match.id;
  const last =
    suggestions !== undefined &&
    suggestions.id >= match.firstId &&
    suggestions.id <= match.id
      ? suggestions.items
      : undefined;
  const items = last ?? [];
  const emptyText =
    trigger.emptyText ??
    (trigger.hasMultiWordQuery === true ? undefined : "No results");
  const textFor = () => {
    if (items.length > 0) return undefined;
    if (isAnswered) return emptyText;
    // Prose after a name no one has shows nothing, not even a search.
    const isProse = last !== undefined && emptyText === undefined;
    return isSlow && !isProse
      ? (trigger.loadingText ?? "Searching…")
      : undefined;
  };
  const text = textFor();
  return items.length === 0 && text === undefined
    ? undefined
    : { trigger, items, isAnswered, text };
};

const activeIndex = (props: Props, model: Model) =>
  Math.min(model.active, (props.suggestions?.items.length ?? 0) - 1);

export const ChatEditor = Html.component({
  name: "AstryxChatEditor",
  props: ChatEditorProps,
  model: ChatEditorModel,
  message: ChatEditorMessage,
  events: ChatEditorEvents,
  reads: scopeReads,
  restore: false,
}).make({
  init: () => ({
    isReady: false,
    match: null,
    lastId: 0,
    isSlow: false,
    active: 0,
    openToken: null,
    hasKeyboardFocus: false,
    sends: 0,
  }),
  update: ($, message) => {
    const accept = (index: number) => {
      const { match } = $.model;
      const { suggestions } = $.props;
      const item =
        suggestions !== undefined && suggestions.id === match?.id
          ? suggestions.items[index]
          : undefined;
      return item === undefined || match === null
        ? $.model
        : $.emit(
            ChatEditorEvents.AcceptedSuggestion({
              character: match.character,
              id: item.id,
            }),
          ).run(
            Accept.make({
              ref: Editor,
              insertion: item.insertion,
              character: match.character,
              query: match.query,
            }),
          );
    };
    const onReport = (report: EditorReport) => {
      switch (report._tag) {
        case "Ready": {
          return $.evolve({ isReady: true });
        }
        case "Edited": {
          return $.emit(ChatEditorEvents.Edited(report));
        }
        case "Submitted": {
          return $.evolve({ sends: $.model.sends + 1 }).emit(
            ChatEditorEvents.Submitted({
              draft: report.draft,
              text: serialize(report.draft).trim(),
            }),
          );
        }
        case "AddedFiles": {
          const { taken, wrongType, tooLarge } = sortFiles(report.files, {
            accept: $.props.acceptedFiles,
            maxSize: $.props.maxFileSize,
          });
          const rejections = [
            { files: wrongType, reason: "invalid-type" as const },
            { files: tooLarge, reason: "file-too-large" as const },
          ].filter(({ files }) => files.length > 0);
          return $.emit(
            ...(taken.length > 0
              ? [ChatEditorEvents.AddedFiles({ files: taken })]
              : []),
            ...rejections.map((rejection) =>
              ChatEditorEvents.RejectedFiles(rejection),
            ),
          );
        }
        case "PastedText": {
          return $.emit(ChatEditorEvents.PastedText(report));
        }
        case "OpenedToken": {
          return $.evolve({ openToken: report.id });
        }
        case "PressedKey": {
          const count = $.props.suggestions?.items.length ?? 0;
          const active = activeIndex($.props, $.model);
          if (report.action === "accept") return accept(active);
          if (count === 0) return $.model;
          const next = ListNavigation.step(
            active,
            count - 1,
            report.action === "next" ? 1 : -1,
          );
          return $.evolve({ active: next }).run(
            HtmlCommand.ScrollIntoView.make({
              ref: OptionRow.at(String(next)),
              options: { block: "nearest" },
            }).pipe(Command.asNoop),
          );
        }
        case "Matched": {
          const { match } = report;
          const { match: before, lastId } = $.model;
          if (match === null) return $.evolve({ match: null });
          if (
            match.character === before?.character &&
            match.query === before.query
          )
            return $.model;
          const id = lastId + 1;
          return $.evolve({
            match: {
              ...match,
              id,
              firstId:
                before?.character === match.character ? before.firstId : id,
            },
            lastId: id,
            isSlow: false,
            active: 0,
          })
            .emit(ChatEditorEvents.Queried({ ...match, id }))
            .run(WaitForAnswer.make({ id }));
        }
      }
    };
    switch (message._tag) {
      case "Reported": {
        return onReport(message.report);
      }
      case "WaitedForAnswer": {
        return $.model.match?.id === message.id
          ? $.evolve({ isSlow: true })
          : $.model;
      }
      case "PressedOption": {
        return accept(message.index);
      }
      case "HoveredOption": {
        return $.evolve({ active: message.index });
      }
      case "DismissedSuggestions": {
        return $.run(DismissSuggestions.make({ ref: Editor }));
      }
      case "MovedFocus": {
        return $.evolve({ hasKeyboardFocus: message.isKeyboard });
      }
      case "PressedSend": {
        return $.run(Submit.make({ ref: Editor }));
      }
      case "PressedStop": {
        return $.emit(ChatEditorEvents.Stopped());
      }
      case "PickedFiles": {
        return $.emit(ChatEditorEvents.AddedFiles(message));
      }
      case "RejectedFiles": {
        const { files, reason } = message;
        return reason === "too-many-files"
          ? $.model
          : $.emit(ChatEditorEvents.RejectedFiles({ files, reason }));
      }
      case "ClosedToken": {
        return $.evolve({ openToken: null });
      }
      case "PressedExpand": {
        const { openToken } = $.model;
        return openToken === null
          ? $.model
          : $.evolve({ openToken: null }).run(
              ExpandToken.make({ ref: Editor, id: openToken }),
            );
      }
    }
  },
  parts: (p, model) => {
    const { props } = p;
    const {
      draft,
      suggestions,
      lookOf,
      openableTokens,
      isDisabled = false,
      triggers = [],
    } = props;
    const editorId = p.id("editor");
    const listId = p.id("suggestions");
    const anchorId = p.id("anchor");
    const chipIdPrefix = `${p.id("chip")}-`;
    const shown = suggestionsOf(props, model);
    const active =
      shown?.isAnswered === true && shown.items.length > 0
        ? activeIndex(props, model)
        : undefined;
    const optionId = (index: number) => p.id("option", String(index));
    const place = Positioning.trackArgs(
      {
        side: "top",
        align: "start",
        sideOffset: 4,
        collisionPadding: layerGutter(p.reads.scope),
        sticky: p.reads.scope?.layerInset !== undefined,
        positionMethod: "fixed",
      },
      { side: "top", anchorSelector: `[id="${anchorId}"]` },
    );
    const { openToken } = model;
    const openSegment =
      openToken === null || tokenOffset(draft, openToken) === undefined
        ? undefined
        : draft.segments.find(
            (segment) =>
              segment._tag === "Token" && segment.token.id === openToken,
          );
    const editor = p.part("div", (b) =>
      b
        .ref(Editor)
        .id(editorId)
        .attr("role", "textbox")
        .attr("tabindex", "0")
        .attr("aria-multiline", "true")
        .attr("aria-disabled", isDisabled ? "true" : undefined)
        .attr("aria-autocomplete", triggers.length > 0 ? "list" : undefined)
        .attr("aria-controls", active === undefined ? undefined : listId)
        .attr(
          "aria-activedescendant",
          active === undefined ? undefined : optionId(active),
        )
        .onMount(
          RunEditor({
            draft,
            revision: props.revision,
            isDisabled,
            triggers,
            answered:
              model.match !== null && suggestions?.id === model.match.id
                ? {
                    character: model.match.character,
                    query: model.match.query,
                    rows: suggestions.items.length,
                  }
                : undefined,
            submitOnEnter: props.submitOnEnter ?? "always",
            hasHistory: props.hasHistory ?? true,
            longPaste: props.longPaste ?? "token",
            longPasteLength: props.longPasteLength ?? LONG_PASTE,
            openableTokens,
            suggestionsAnchorId: anchorId,
            chipIdPrefix,
            lookOf,
            answeredSends: model.sends,
          }).pipe(
            Mount.map((report) => ChatEditorMessage.Reported({ report })),
          ),
        ),
    );
    const canSend = !isDisabled && !isEmpty(draft);
    const own = {
      isReady: model.isReady,
      hasKeyboardFocus: model.hasKeyboardFocus,
      canSend,
      shown: shown && { ...shown, active },
      openSegment,
      anchor: p.part("span", (b) => b.id(anchorId).attr("aria-hidden", "true")),
      focusArea: p.part("div", (b) =>
        b.onMount(
          FocusFromFrame({ editorId }).pipe(
            Mount.map((isKeyboard) =>
              ChatEditorMessage.MovedFocus({ isKeyboard }),
            ),
          ),
        ),
      ),
      positioner: p.part("div", (b) =>
        b
          .attr("style", Positioning.positionerStyle(place.positionMethod))
          .popover("manual", true)
          .onMount(
            Positioning.TrackPosition(place).pipe(
              Mount.map(() => Component.noop),
            ),
          ),
      ),
      popup: p.part("div", (b) =>
        b
          .on("mousedown", () => undefined, { preventDefault: "always" })
          .onMount(
            Dismissal.TrackDismissal({
              insideSelector: `[id="${editorId}"]`,
            }).pipe(Mount.map(() => ChatEditorMessage.DismissedSuggestions())),
          ),
      ),
      list: p.part("div", (b) =>
        b
          .id(listId)
          .attr("role", "listbox")
          .attr("aria-label", shown?.trigger.label ?? "Suggestions")
          .attr("aria-busy", shown?.isAnswered === false ? "true" : undefined),
      ),
      option: (index: number) =>
        p.part("div", (b) =>
          b
            .ref(OptionRow.at(String(index)))
            .id(optionId(index))
            .attr("role", "option")
            .attr("aria-selected", index === active ? "true" : "false")
            .attr(
              "aria-disabled",
              shown?.isAnswered === true ? undefined : "true",
            )
            .on("click", ChatEditorMessage.PressedOption({ index }))
            .on("pointermove", ({ pointerType }) =>
              pointerType === "mouse" && index !== active
                ? ChatEditorMessage.HoveredOption({ index })
                : undefined,
            ),
        ),
      send: p.part("button", (b) =>
        b
          .attr("type", "button")
          .attr("aria-disabled", canSend ? undefined : "true")
          .on("mousedown", () => undefined, { preventDefault: "always" })
          .on("click", ChatEditorMessage.PressedSend()),
      ),
      stop: p.part("button", (b) =>
        b
          .attr("type", "button")
          .on("mousedown", () => undefined, { preventDefault: "always" })
          .on("click", ChatEditorMessage.PressedStop()),
      ),
      expand: p.part("button", (b) =>
        b.attr("type", "button").on("click", ChatEditorMessage.PressedExpand()),
      ),
    };
    return p.child(KitPopover.Popover, {
      props: {
        open: openSegment !== undefined,
        anchor: chipIdPrefix + (openToken ?? ""),
        side: "top",
        align: "start",
        sideOffset: 4,
        collisionPadding: layerGutter(p.reads.scope),
        sticky: p.reads.scope?.layerInset !== undefined,
      },
      onEmit: {
        RequestedOpen: () => undefined,
        RequestedClose: () => ChatEditorMessage.ClosedToken(),
        Settled: () => undefined,
      },
      parts: (card) =>
        p.child(KitFileDrop.FileDrop, {
          props: {
            accept: props.acceptedFiles,
            maxSize: props.maxFileSize,
            multiple: true,
            disabled: isDisabled,
          },
          onEmit: {
            Picked: ({ files }) => ChatEditorMessage.PickedFiles({ files }),
            Rejected: ({ files, reason }) =>
              ChatEditorMessage.RejectedFiles({ files, reason }),
          },
          parts: (fileDrop) => ({
            ...own,
            card,
            /** Takes `card.finalFocus` too, so a closed card gives focus back. */
            editor,
            /** The element files can be dropped on. */
            dropArea: fileDrop.root,
            isDraggedOver: fileDrop.dragOver,
            /** Makes a button open the file picker. */
            attach: fileDrop.trigger,
          }),
        }),
    });
  },
});
