/**
 * Owns the content of a composer's editor, takes its input and reports each
 * edit. The draft's rules are in `chatDraft`, the keys' in `chatKeys`, undo and
 * the app's answers in `chatEditHistory`, and the element in `chatEditorDom`.
 *
 * - The browser makes an edit and this reads it, but for those browsers make
 *   differently: a new line, a paste, a drop, removing a token.
 * - Undo is its own, since a browser's goes wrong once a page writes to the
 *   element.
 * - Every write but the browser's own ends a composition, whose text it
 *   replaces. So a refusal waits for the composition to end, and a draft of the
 *   app's own does not.
 */

import * as ChatDraft from "./chatDraft.ts";
import * as History from "./chatEditHistory.ts";
import {
  type ChipLook,
  type ChipOptions,
  lineStartSide,
  markInterim,
  offsetAt,
  openLineStarts,
  readDraft,
  readSelection,
  rectAt,
  redrawChips,
  TOKEN_ATTRIBUTE,
  writeDraft,
  writeSelection,
} from "./chatEditorDom.ts";
import { type ChatInsertion, isPlainText } from "./chatInsertion.ts";
import {
  actionForKey,
  type ChatKeyAction,
  type ChatKeyState,
} from "./chatKeys.ts";
import type { ChatToken } from "./chatToken.ts";
import { type ChatTrigger, matchTrigger } from "./chatTriggers.ts";
import type { ChatWords } from "./chatWords.ts";
import { pastedTextLabel } from "./pastedText.ts";

type Draft = ChatDraft.ChatDraft;
type Range = ChatDraft.ChatDraftRange;

export interface EditorSettings {
  readonly draft: Draft;
  readonly revision: number;
  readonly isDisabled: boolean;
  readonly triggers: readonly ChatTrigger[];
  /** The query the app has answered, and with how many rows. */
  readonly answered:
    | {
        readonly character: string;
        readonly query: string;
        readonly rows: number;
      }
    | undefined;
  readonly submitOnEnter: ChatKeyState["submitOnEnter"];
  readonly hasHistory: boolean;
  readonly longPaste: "token" | "text" | "event";
  readonly longPasteLength: number;
  readonly openableTokens: "pasted" | "all";
  readonly suggestionsAnchorId: string;
  readonly chipIdPrefix: string;
  readonly lookOf: (token: ChatToken) => ChipLook;
  /** How many sends the app has had the chance to answer. */
  readonly answeredSends: number;
}

export interface EditorReports {
  readonly edited: (draft: Draft, revision: number) => void;
  readonly submitted: (draft: Draft) => void;
  readonly matched: (
    match: { readonly character: string; readonly query: string } | null,
  ) => void;
  readonly pressed: (action: "accept" | "next" | "previous") => void;
  readonly openedToken: (id: string) => void;
  readonly pastedFiles: (files: readonly File[]) => void;
  readonly pastedText: (text: string) => void;
}

interface InsertOptions {
  /** Whether a space follows, one that is there or a new one. */
  readonly spaceAfter?: boolean;
  /** How much of what follows the caret goes after. */
  readonly caretAfterTyped?: number;
}

interface Match {
  readonly character: string;
  readonly query: string;
  readonly start: number;
}

const SAME_KIND_UNDO_GROUP_MS = 500;

/** The clipboard's or a drop's text, with one kind of line break. */
const textIn = (data: DataTransfer | null) =>
  (data?.getData("text/plain") ?? "")
    .replaceAll(/\r\n?/gu, "\n")
    .replaceAll("\uFEFF", "");

/** Scripts that put no space between words. */
const UNSPACED =
  /^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u;

const isApple = () => /Mac|iPhone|iPad/u.test(navigator.platform);

const collapsed = (offset: number): Range => ({ start: offset, end: offset });

export class ChatEditorSession {
  private readonly controller = new AbortController();
  /** The one the app answered last, then one for each edit since. */
  private states: readonly History.EditorState[];
  private revision: number;
  /** Every token seen, so undo can bring one back. */
  private readonly segments = new Map<string, ChatDraft.ChatDraftSegment>();
  private lastEdit = { kind: "", at: 0 };
  private composition: { hasUndoStep: boolean } | null = null;
  private isSentUnedited = false;
  private sends = 0;
  private isCaretWaiting = false;
  private readonly sent: Draft[] = [];
  private recalled: { readonly index: number; readonly unsent: Draft } | null =
    null;
  private match: Match | null = null;
  private lastMatchWithoutRows: Match | null = null;
  private lastMatchStart = 0;
  private dismissedStart: number | null = null;
  private isEnterWaiting = false;
  private lineStartSide: ReturnType<typeof lineStartSide>;
  private interim: {
    readonly utterance: string;
    readonly range: Range;
  } | null = null;
  private ignoredUtterance = "";
  private readonly wordsHeardWhileComposing = new Map<string, ChatWords>();

  private readonly root: HTMLElement;
  private settings: EditorSettings;
  private readonly report: EditorReports;

  constructor(
    root: HTMLElement,
    settings: EditorSettings,
    report: EditorReports,
  ) {
    this.root = root;
    this.settings = settings;
    this.report = report;
    this.revision = settings.revision;
    this.states = [
      History.newState({
        draft: settings.draft,
        selection: collapsed(ChatDraft.draftLength(settings.draft)),
      }),
    ];
    this.write(settings.draft);
    this.showEmpty();
    this.showEditable();
    this.listen();
  }

  private get state(): History.EditorState {
    const state = this.states.at(-1);
    if (state === undefined) throw new Error("an editor has no state");
    return state;
  }

  private get draft() {
    return this.state.draft;
  }

  private get selection() {
    return this.state.selection;
  }

  private select(selection: Range) {
    this.states = [...this.states.slice(0, -1), { ...this.state, selection }];
  }

  dispose() {
    this.controller.abort();
    if (this.interim !== null) markInterim(this.root, undefined);
  }

  update(settings: EditorSettings) {
    const wasDisabled = this.settings.isDisabled;
    this.settings = settings;
    if (settings.isDisabled !== wasDisabled) this.showEditable();
    this.settleEnter();
    this.takeAnswer();
  }

  focus() {
    this.root.focus();
    this.showSelection();
  }

  insert(insertion: ChatInsertion) {
    if (this.settings.isDisabled) return;
    this.root.focus({ preventScroll: true });
    this.replace(this.selection, insertion, {
      spaceAfter: !isPlainText(insertion),
    });
  }

  /**
   * Puts `insertion` in place of the trigger and the `query` it was picked for.
   * What was typed since stays, after it.
   */
  accept(insertion: ChatInsertion, character: string, query: string) {
    if (this.settings.isDisabled) return;
    const start = this.lastMatchStart;
    const range = { start, end: start + character.length + query.length };
    const replaced = ChatDraft.sliceDraft(this.draft, range);
    if (ChatDraft.serialize(replaced) !== character + query) return;
    // The text put in can start with the trigger itself.
    this.dismissedStart = start;
    this.replace(range, insertion, {
      spaceAfter: true,
      caretAfterTyped: Math.max(0, this.selection.end - range.end),
    });
  }

  dismissSuggestions() {
    this.dismissedStart = this.match?.start ?? null;
    this.setMatch(null);
  }

  expandToken(id: string) {
    if (this.settings.isDisabled) return;
    const start = ChatDraft.tokenOffset(this.draft, id);
    const segment = this.segments.get(id);
    if (start === undefined || segment?._tag !== "Token") return;
    this.edit(
      ChatDraft.expandToken(this.draft, id),
      collapsed(start + segment.token.value.length),
    );
  }

  submit() {
    this.takeBrowserEdit("input");
    const { isDisabled, answeredSends } = this.settings;
    if (isDisabled || ChatDraft.isEmpty(this.draft)) return;
    if (this.isSentUnedited && answeredSends < this.sends) return;
    const last = this.sent.at(-1);
    if (last === undefined || !ChatDraft.isSameDraft(last, this.draft))
      this.sent.push(this.draft);
    this.recalled = null;
    this.setMatch(null);
    this.ignoreSpokenWords();
    this.isSentUnedited = true;
    this.sends += 1;
    this.report.submitted(this.draft);
  }

  dictate(words: ChatWords) {
    if (this.settings.isDisabled) return;
    if (this.composition !== null) {
      this.wordsHeardWhileComposing.set(
        words._tag === "Heard" ? words.utterance : words._tag,
        words,
      );
      return;
    }
    switch (words._tag) {
      case "Heard": {
        if (words.utterance !== this.ignoredUtterance) this.hear(words);
        return;
      }
      case "Finished": {
        this.keepInterim();
        return;
      }
      case "Cancelled": {
        const { interim } = this;
        this.keepInterim();
        if (interim !== null) this.writeSpoken(interim.range, "", true);
      }
    }
  }

  private writeWordsHeard() {
    const heard = [...this.wordsHeardWhileComposing.values()];
    this.wordsHeardWhileComposing.clear();
    for (const words of heard) this.dictate(words);
  }

  private hear({
    utterance,
    text,
    isFinal,
  }: Extract<ChatWords, { readonly _tag: "Heard" }>) {
    if (this.interim?.utterance !== utterance) this.keepInterim();
    this.takeSelection();
    const { interim } = this;
    const range = interim?.range ?? this.selection;
    const beside = (start: number) =>
      ChatDraft.serialize(
        ChatDraft.sliceDraft(this.draft, { start, end: start + 1 }),
      );
    const words = text.trim();
    const isSpaced = words !== "" && !UNSPACED.test(words);
    const isAfterWord = /\S$/u.test(beside(range.start - 1));
    const isBeforeSpace = /^\s/u.test(beside(range.end));
    const written = [
      isSpaced && isAfterWord ? " " : "",
      words,
      isSpaced && isFinal && !isBeforeSpace ? " " : "",
    ].join("");
    this.interim = null;
    // One undo takes back the whole utterance.
    this.writeSpoken(range, written, interim === null);
    if (isFinal) this.ignoredUtterance = utterance;
    else
      this.interim = {
        utterance,
        range: { start: range.start, end: range.start + written.length },
      };
    this.showInterim();
  }

  private writeSpoken(range: Range, text: string, isNewStep: boolean) {
    const draft = ChatDraft.replaceRange(
      this.draft,
      range,
      ChatDraft.fromText(text),
    );
    const { start, end } = this.selection;
    const move = (offset: number) =>
      offset === range.end
        ? range.start + text.length
        : ChatDraft.moveOffset(this.draft, draft, offset);
    const selection = {
      start: move(start === range.start && end === range.end ? end : start),
      end: move(end),
    };
    this.lastEdit = { kind: "", at: 0 };
    this.show(History.edited(this.state, { draft, selection }, isNewStep));
  }

  /** Makes the interim words text like any other. */
  private keepInterim() {
    if (this.interim === null) return;
    this.ignoredUtterance = this.interim.utterance;
    this.interim = null;
    this.showInterim();
  }

  private ignoreSpokenWords() {
    this.keepInterim();
    for (const words of this.wordsHeardWhileComposing.values())
      if (words._tag === "Heard") this.ignoredUtterance = words.utterance;
    this.wordsHeardWhileComposing.clear();
  }

  private moveInterim(from: Draft, to: Draft) {
    if (this.interim === null) return;
    const range = ChatDraft.moveRange(from, to, this.interim.range);
    if (range === undefined) this.keepInterim();
    else this.interim = { ...this.interim, range };
    this.showInterim();
  }

  private showInterim() {
    markInterim(this.root, this.interim?.range);
  }

  private takeAnswer() {
    const { draft, revision } = this.settings;
    if (revision < this.revision) return;
    this.revision = revision;
    this.takeTokens(draft);
    const answer = History.answerOf(this.states, draft, this.isSentUnedited);
    if (answer._tag === "Kept") {
      this.states = [this.state];
      return;
    }
    if (answer._tag === "Refused") {
      if (this.composition === null) this.putBack(answer.state);
      return;
    }
    const move = (offset: number) =>
      ChatDraft.moveOffset(this.draft, draft, offset);
    const { start, end } = this.selection;
    this.putBack(
      History.newState({
        draft,
        selection: { start: move(start), end: move(end) },
      }),
    );
  }

  /** A token can change while it is there, as an upload's does. */
  private takeTokens(draft: Draft) {
    const changed = new Map(
      draft.segments.flatMap((segment) => {
        if (segment._tag === "Text") return [];
        const known = this.segments.get(segment.token.id);
        return known === undefined || ChatDraft.isSameSegment(segment, known)
          ? []
          : [[segment.token.id, segment] as const];
      }),
    );
    if (changed.size === 0) return;
    this.remember(draft);
    const renew = <T extends History.EditorText>(text: T): T => ({
      ...text,
      draft: ChatDraft.withTokens(text.draft, changed),
    });
    this.states = this.states.map((state) => ({
      ...renew(state),
      undo: state.undo.map((text) => renew(text)),
      redo: state.redo.map((text) => renew(text)),
    }));
    this.takeSelection();
    redrawChips(this.root, (id) => this.segments.get(id), this.chips);
    this.showInterim();
    if (this.composition === null) this.showSelection();
  }

  private settleEnter() {
    const suggestions = this.suggestions();
    if (suggestions === "none") this.lastMatchWithoutRows = this.match;
    if (suggestions === "pending") return;
    const isWaiting = this.isEnterWaiting;
    this.isEnterWaiting = false;
    // Without rows it does nothing: a send cannot be taken back.
    if (isWaiting && suggestions === "rows") this.report.pressed("accept");
  }

  private showEditable() {
    this.root.contentEditable = this.settings.isDisabled ? "false" : "true";
  }

  private get chips(): ChipOptions {
    return {
      lookOf: this.settings.lookOf,
      isOpenable: (segment) => this.isOpenable(segment),
      idPrefix: this.settings.chipIdPrefix,
    };
  }

  private remember(draft: Draft) {
    for (const segment of draft.segments)
      if (segment._tag === "Token")
        this.segments.set(segment.token.id, segment);
  }

  private write(draft: Draft) {
    this.remember(draft);
    writeDraft(this.root, draft, this.chips);
    // Chrome sends no `compositionend` for text that is taken away.
    this.composition = null;
  }

  private showEmpty() {
    this.root.toggleAttribute(
      "data-empty",
      ChatDraft.draftLength(this.draft) === 0,
    );
  }

  private hasFocus() {
    return this.root.ownerDocument.activeElement === this.root;
  }

  /** In Chrome, selecting in an element focuses it, so this waits for focus. */
  private showSelection() {
    this.isCaretWaiting = !this.hasFocus();
    if (!this.isCaretWaiting) writeSelection(this.root, this.selection);
  }

  /** Shows a state that is the app's answer, not an edit to report. */
  private putBack(state: History.EditorState) {
    this.states = [state];
    this.lastEdit = { kind: "", at: 0 };
    this.ignoreSpokenWords();
    this.write(state.draft);
    this.showEmpty();
    this.showSelection();
    this.rematch();
  }

  /** Whether undo stops before an edit, or takes it with the last one. */
  private isNewStep(kind: string) {
    const { composition, lastEdit } = this;
    const at = performance.now();
    this.lastEdit = { kind, at };
    if (composition !== null) {
      const isFirst = !composition.hasUndoStep;
      composition.hasUndoStep = true;
      return isFirst;
    }
    return (
      kind === "" ||
      kind !== lastEdit.kind ||
      at - lastEdit.at >= SAME_KIND_UNDO_GROUP_MS
    );
  }

  private change(state: History.EditorState) {
    this.moveInterim(this.draft, state.draft);
    this.states = [...this.states, state];
    this.revision += 1;
    this.isSentUnedited = false;
    this.showEmpty();
    this.report.edited(state.draft, this.revision);
    this.rematch();
  }

  private edit(draft: Draft, selection: Range) {
    this.lastEdit = { kind: "", at: 0 };
    this.show(History.edited(this.state, { draft, selection }, true));
  }

  private show(state: History.EditorState) {
    this.write(state.draft);
    this.change(state);
    this.showSelection();
    this.scrollToCaret();
    this.writeWordsHeard();
  }

  private scrollToCaret() {
    const caret = rectAt(this.root, this.selection.end);
    const box = this.root.getBoundingClientRect();
    if (caret.bottom > box.bottom)
      this.root.scrollTop += caret.bottom - box.bottom;
    else if (caret.top < box.top) this.root.scrollTop += caret.top - box.top;
  }

  private takeBrowserEdit(kind: string) {
    const draft = readDraft(this.root, (id) => this.segments.get(id));
    const selection = readSelection(this.root, draft) ?? this.selection;
    if (ChatDraft.isSameDraft(draft, this.draft)) {
      this.select(selection);
      return;
    }
    const isNewStep = this.isNewStep(kind);
    this.change(History.edited(this.state, { draft, selection }, isNewStep));
  }

  private openLineStarts() {
    if (this.composition === null && openLineStarts(this.root))
      this.showSelection();
  }

  private replace(
    range: Range,
    insertion: ChatInsertion,
    options: InsertOptions,
  ) {
    const segment = isPlainText(insertion)
      ? ChatDraft.textSegment(insertion)
      : ChatDraft.tokenSegment({
          ...insertion,
          id: ChatDraft.freshId("token", new Set(this.segments.keys())),
        });
    this.replaceWith(range, segment, options);
  }

  private replaceWith(
    range: Range,
    segment: ChatDraft.ChatDraftSegment,
    { spaceAfter = false, caretAfterTyped = 0 }: InsertOptions = {},
  ) {
    const after = ChatDraft.serialize(
      ChatDraft.sliceDraft(this.draft, {
        start: range.end,
        end: range.end + 1,
      }),
    );
    const hasSpace = /^[^\S\n]/u.test(after);
    const inserted = ChatDraft.fromSegments([
      segment,
      ChatDraft.textSegment(spaceAfter && !hasSpace ? " " : ""),
    ]);
    const caret =
      range.start +
      ChatDraft.draftLength(inserted) +
      (spaceAfter && hasSpace && caretAfterTyped === 0 ? 1 : 0) +
      caretAfterTyped;
    this.edit(
      ChatDraft.replaceRange(this.draft, range, inserted),
      collapsed(caret),
    );
  }

  private insertText(text: string) {
    this.replaceWith(this.selection, ChatDraft.textSegment(text));
  }

  private step(state: History.EditorState | undefined) {
    if (state === undefined) return;
    this.lastEdit = { kind: "", at: 0 };
    this.show(state);
  }

  private get isRecalling() {
    return (
      this.recalled !== null &&
      ChatDraft.isSameDraft(
        this.draft,
        this.sent[this.recalled.index] ?? ChatDraft.emptyDraft,
      )
    );
  }

  private recall(step: -1 | 1) {
    const from =
      this.isRecalling && this.recalled !== null
        ? this.recalled
        : { index: this.sent.length, unsent: this.draft };
    const index = from.index + step;
    const draft = this.sent[index] ?? from.unsent;
    this.recalled =
      index < this.sent.length ? { index, unsent: from.unsent } : null;
    this.edit(draft, { start: 0, end: ChatDraft.draftLength(draft) });
  }

  private rematch() {
    const { start, end } = this.selection;
    const before = ChatDraft.textBefore(this.draft, start);
    const found =
      start === end && this.hasFocus()
        ? matchTrigger(before, this.settings.triggers)
        : undefined;
    const at = found && start - found.length;
    if (at !== this.dismissedStart) this.dismissedStart = null;
    this.setMatch(
      found === undefined || at === undefined || at === this.dismissedStart
        ? null
        : { character: found.character, query: found.query, start: at },
    );
  }

  private setMatch(match: Match | null) {
    const isSame =
      match?.character === this.match?.character &&
      match?.query === this.match?.query &&
      match?.start === this.match?.start;
    this.match = match;
    if (!isSame) this.isEnterWaiting = false;
    if (match !== null) this.lastMatchStart = match.start;
    this.placeAnchor();
    if (!isSame)
      this.report.matched(
        match && { character: match.character, query: match.query },
      );
  }

  /** Keeps the anchor on the trigger as the text wraps or scrolls. */
  private placeAnchor() {
    const anchor = this.root.ownerDocument.querySelector<HTMLElement>(
      `[id="${this.settings.suggestionsAnchorId}"]`,
    );
    const parent = anchor?.offsetParent;
    if (this.match === null || !anchor || !parent) return;
    const box = parent.getBoundingClientRect();
    const rect = rectAt(this.root, this.match.start);
    Object.assign(anchor.style, {
      left: `${String(rect.left - box.left)}px`,
      top: `${String(rect.top - box.top)}px`,
      height: `${String(rect.height)}px`,
    });
  }

  private suggestions(): ChatKeyState["suggestions"] {
    const { match, lastMatchWithoutRows: empty } = this;
    const { answered } = this.settings;
    if (match === null) return "closed";
    if (
      answered?.character !== match.character ||
      answered.query !== match.query
    ) {
      // More after a query without rows is prose, and Enter sends it.
      const isProse =
        match.start === empty?.start &&
        match.character === empty.character &&
        match.query.startsWith(empty.query);
      return isProse ? "none" : "pending";
    }
    return answered.rows > 0 ? "rows" : "none";
  }

  private isOpenable(segment: ChatDraft.ChatDraftSegment | undefined) {
    return (
      segment?._tag === "Token" &&
      (this.settings.openableTokens === "all" || segment.isPastedText === true)
    );
  }

  /** The token right before the caret, else right after, that opens. */
  private tokenBeside(): string | undefined {
    const { start } = this.selection;
    return [
      { start: start - 1, end: start },
      { start, end: start + 1 },
    ]
      .flatMap((range) =>
        ChatDraft.tokensOf(ChatDraft.sliceDraft(this.draft, range)),
      )
      .find(({ id }) => this.isOpenable(this.segments.get(id)))?.id;
  }

  private act(action: ChatKeyAction) {
    switch (action) {
      case "wait": {
        return;
      }
      case "dismiss": {
        this.dismissSuggestions();
        return;
      }
      case "accept":
      case "next":
      case "previous": {
        this.report.pressed(action);
        return;
      }
      case "undo": {
        this.step(History.undone(this.state));
        return;
      }
      case "redo": {
        this.step(History.redone(this.state));
        return;
      }
      case "older": {
        this.recall(-1);
        return;
      }
      case "newer": {
        this.recall(1);
        return;
      }
      case "send": {
        this.submit();
        return;
      }
      case "newline": {
        this.insertText("\n");
        return;
      }
      case "open-token": {
        const id = this.tokenBeside();
        if (id !== undefined) this.report.openedToken(id);
      }
    }
  }

  private actionFor(key: Parameters<typeof actionForKey>[0]) {
    const { start, end } = this.selection;
    const { hasHistory, submitOnEnter } = this.settings;
    const isAtStart = start === 0 && (end === 0 || this.isRecalling);
    const isAtEnd = end === ChatDraft.draftLength(this.draft);
    const older = this.isRecalling ? this.recalled?.index : this.sent.length;
    return actionForKey(key, {
      suggestions: this.suggestions(),
      submitOnEnter,
      canRecallOlder: hasHistory && isAtStart && (older ?? 0) > 0,
      canRecallNewer: hasHistory && isAtEnd && this.isRecalling,
      isBesideOpenableToken: this.tokenBeside() !== undefined,
    });
  }

  private onKeyDown(event: KeyboardEvent) {
    if (this.settings.isDisabled) return;
    this.takeSelection();
    const { ctrlKey, metaKey } = event;
    const action = this.actionFor({
      key: event.key,
      shift: event.shiftKey,
      alt: event.altKey,
      controlOrCommand: ctrlKey || metaKey,
      platformModifier: isApple() ? metaKey : ctrlKey,
      // Safari before the fix of WebKit bug 311717 ends the composition before
      // its last key.
      // oxlint-disable-next-line typescript/no-deprecated -- only `keyCode` tells
      isComposing: this.composition !== null || event.keyCode === 229,
    });
    if (action === undefined) return;
    event.preventDefault();
    if (action === "wait" && event.key === "Enter") this.isEnterWaiting = true;
    this.act(action);
  }

  private onBeforeInput(event: InputEvent) {
    const { inputType } = event;
    if (this.settings.isDisabled) {
      event.preventDefault();
      return;
    }
    if (inputType === "historyUndo" || inputType === "historyRedo") {
      event.preventDefault();
      this.act(inputType === "historyUndo" ? "undo" : "redo");
      return;
    }
    if (inputType.startsWith("format")) {
      event.preventDefault();
      return;
    }
    if (this.composition !== null || !event.cancelable) return;
    if (inputType === "insertParagraph" || inputType === "insertLineBreak") {
      // A touch keyboard's Enter: `onKeyDown` takes the others.
      event.preventDefault();
      this.takeSelection();
      const action = this.actionFor({
        key: "Enter",
        shift: inputType === "insertLineBreak",
        alt: false,
        controlOrCommand: false,
        platformModifier: false,
        isComposing: false,
      });
      if (action !== undefined) this.act(action);
      return;
    }
    if (!inputType.startsWith("delete")) return;
    this.takeSelection();
    const { start, end } = this.selection;
    if (start !== end) return;
    const before = { start: start - 1, end: start };
    const after = { start, end: start + 1 };
    const hasToken = (range: Range) =>
      ChatDraft.tokensOf(ChatDraft.sliceDraft(this.draft, range)).length > 0;
    const isBackward = inputType.endsWith("Backward");
    const isAtLineStart =
      isBackward &&
      hasToken(after) &&
      ChatDraft.textBefore(this.draft, start).endsWith("\n");
    const isOneUnit = inputType.startsWith("deleteContent");
    const range = isBackward ? before : after;
    if (!isAtLineStart && !(isOneUnit && hasToken(range))) return;
    event.preventDefault();
    this.remove(range);
  }

  private remove(range: Range) {
    this.edit(
      ChatDraft.replaceRange(this.draft, range, ChatDraft.emptyDraft),
      collapsed(range.start),
    );
  }

  private onPaste(event: ClipboardEvent) {
    event.preventDefault();
    if (this.settings.isDisabled) return;
    const { clipboardData } = event;
    const text = textIn(clipboardData);
    const files = [...(clipboardData?.files ?? [])];
    // Copied cells come as text, HTML and a picture of them.
    const isPictureOfText =
      text !== "" &&
      clipboardData?.types.includes("text/html") === true &&
      files.every(({ type }) => type.startsWith("image/"));
    if (files.length > 0 && !isPictureOfText) {
      this.report.pastedFiles(files);
      return;
    }
    if (text === "") return;
    this.takeSelection();
    const { longPaste, longPasteLength } = this.settings;
    if (longPaste === "text" || text.length <= longPasteLength) {
      this.insertText(text);
      return;
    }
    if (longPaste === "event") {
      this.report.pastedText(text);
      return;
    }
    this.replaceWith(
      this.selection,
      {
        _tag: "Token",
        isPastedText: true,
        token: {
          id: ChatDraft.freshId("token", new Set(this.segments.keys())),
          value: text,
          label: pastedTextLabel(text),
        },
      },
      { spaceAfter: true },
    );
  }

  private onDrop(event: DragEvent) {
    // The kit's `FileDrop` around this takes files.
    if (event.dataTransfer?.types.includes("Files") === true) return;
    event.preventDefault();
    // Focus brings the old caret back, so the place is read before it.
    const offset = offsetAt(this.root, event.clientX, event.clientY);
    const text = textIn(event.dataTransfer);
    if (this.settings.isDisabled || offset === undefined || text === "") return;
    this.root.focus({ preventScroll: true });
    this.replaceWith(collapsed(offset), ChatDraft.textSegment(text));
  }

  private onCopy(event: ClipboardEvent) {
    this.takeSelection();
    const { start, end } = this.selection;
    if (start === end) {
      // What is selected can be the character that holds a line's start.
      if (getSelection()?.isCollapsed === false) event.preventDefault();
      return;
    }
    event.preventDefault();
    event.clipboardData?.setData(
      "text/plain",
      ChatDraft.serialize(ChatDraft.sliceDraft(this.draft, this.selection)),
    );
    if (event.type === "cut" && !this.settings.isDisabled)
      this.remove(this.selection);
  }

  private takeSelection() {
    if (!this.hasFocus() || this.isCaretWaiting) return;
    this.select(readSelection(this.root, this.draft) ?? this.selection);
  }

  private onSelectionChange() {
    if (this.composition !== null || !this.hasFocus()) return;
    const { start, end } = this.selection;
    this.takeSelection();
    this.passLineStart();
    if (start === this.selection.start && end === this.selection.end) return;
    this.lastEdit = { kind: "", at: 0 };
    this.rematch();
  }

  /** Makes one stop of the two sides of an empty line start. */
  private passLineStart() {
    const { lineStartSide: last } = this;
    const side = lineStartSide(this.root);
    this.lineStartSide = side;
    if (side !== "before") return;
    if (last === "after") this.select(collapsed(this.selection.start - 1));
    this.showSelection();
    this.lineStartSide = lineStartSide(this.root);
  }

  private openChip(target: EventTarget | null) {
    const chip =
      target instanceof Element
        ? target.closest(`[${TOKEN_ATTRIBUTE}]`)
        : undefined;
    const id = chip?.getAttribute(TOKEN_ATTRIBUTE) ?? undefined;
    if (id === undefined || !this.isOpenable(this.segments.get(id))) return;
    const at = ChatDraft.tokenOffset(this.draft, id);
    if (at === undefined) return;
    this.select(collapsed(at + 1));
    this.showSelection();
    this.report.openedToken(id);
  }

  private listen() {
    const { root } = this;
    const { signal } = this.controller;
    const page = root.ownerDocument;
    const on = <K extends keyof HTMLElementEventMap>(
      type: K,
      run: (event: HTMLElementEventMap[K]) => void,
    ) => {
      root.addEventListener(type, run, { signal });
    };
    const placeAnchor = () => {
      this.placeAnchor();
    };
    on("keydown", (event) => {
      this.onKeyDown(event);
    });
    on("beforeinput", (event) => {
      this.onBeforeInput(event);
    });
    on("input", ({ inputType }) => {
      this.takeBrowserEdit(inputType);
      this.openLineStarts();
    });
    on("compositionstart", () => {
      this.composition = { hasUndoStep: false };
    });
    on("compositionend", () => {
      this.takeBrowserEdit("insertCompositionText");
      this.composition = null;
      this.openLineStarts();
      this.takeAnswer();
      this.writeWordsHeard();
    });
    on("paste", (event) => {
      this.onPaste(event);
    });
    on("copy", (event) => {
      this.onCopy(event);
    });
    on("cut", (event) => {
      this.onCopy(event);
    });
    on("drop", (event) => {
      this.onDrop(event);
    });
    on("dragstart", (event) => {
      event.preventDefault();
    });
    on("click", ({ target }) => {
      this.openChip(target);
    });
    on("focus", () => {
      if (this.isCaretWaiting) this.showSelection();
      this.rematch();
    });
    on("blur", () => {
      // Chrome puts the caret at the start when focus comes back.
      this.isCaretWaiting = true;
      this.setMatch(null);
    });
    on("scroll", placeAnchor);
    page.defaultView?.addEventListener("resize", placeAnchor, { signal });
    page.addEventListener(
      "selectionchange",
      () => {
        this.onSelectionChange();
      },
      { signal },
    );
  }
}
