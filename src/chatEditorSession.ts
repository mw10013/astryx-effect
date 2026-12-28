/**
 * What runs a composer's editor in the browser: it owns the element's content,
 * takes its input and reports each edit. The draft's rules are in `chatDraft`,
 * the keys' in `chatKeys` and the element's reading in `chatEditorDom`.
 *
 * - The browser makes an edit and this reads the result, but for the edits it
 *   makes differently from browser to browser: a new line, a paste, a drop and
 *   the removal of a token.
 * - Undo is its own and covers every edit, since a browser's forgets what a
 *   page wrote, and then puts back text that was never there.
 */

import * as ChatDraft from "./chatDraft.ts";
import {
  type ChipLook,
  readDraft,
  readSelection,
  rectAt,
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
import { pastedTextLabel } from "./pastedText.ts";

type Draft = ChatDraft.ChatDraft;
type Range = ChatDraft.ChatDraftRange;

/** What the editor needs from the last render. */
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
  /** Which tokens a press opens. */
  readonly opens: "pasted" | "all";
  /** The element the suggestions are placed at. */
  readonly anchorId: string;
  /** What a chip's `id` starts with. */
  readonly chipId: string;
  readonly lookOf: (token: ChatToken) => ChipLook;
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

interface Snapshot {
  readonly draft: Draft;
  readonly selection: Range;
}

const UNDO_LIMIT = 200;
/** Edits of one kind closer than this undo together. */
const UNDO_GROUP_MS = 500;

/**
 * An answer this soon after its query was typed takes an Enter pressed before
 * it. Later, a person has seen that the app is looking.
 */
const EARLY_ENTER_MS = 150;

const isApple = () => /Mac|iPhone|iPad/u.test(navigator.platform);

const collapsed = (offset: number): Range => ({ start: offset, end: offset });

export class ChatEditorSession {
  private readonly controller = new AbortController();
  private draft: Draft;
  private revision: number;
  private selection: Range;
  /** Every token seen, so undo can bring one back. */
  private readonly segments = new Map<string, ChatDraft.ChatDraftSegment>();
  /** What was there before the last edit, which the app can go back to. */
  private previous: Snapshot;
  private undoStack: Snapshot[] = [];
  private redoStack: Snapshot[] = [];
  private lastEdit = { kind: "", at: 0 };
  private isComposing = false;
  private isWriteWaiting = false;
  /** The draft last submitted, the same object until the next edit. */
  private submitted: Draft | null = null;
  private isCaretWaiting = false;
  private readonly sent: Draft[] = [];
  private recalled: { readonly index: number; readonly unsent: Draft } | null =
    null;
  private match: {
    readonly character: string;
    readonly query: string;
    readonly start: number;
  } | null = null;
  /** The last match the app had nothing for. */
  private unmatched: ChatEditorSession["match"] = null;
  private isEnterEarly = false;
  private matchedAt = 0;
  /** Where the last match started. */
  private triggerStart = 0;
  private dismissedStart: number | null = null;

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
    this.draft = settings.draft;
    this.revision = settings.revision;
    this.selection = collapsed(ChatDraft.draftLength(settings.draft));
    this.previous = { draft: this.draft, selection: this.selection };
    this.write(settings.draft);
    this.showEmpty();
    this.showEditable();
    this.listen();
  }

  dispose() {
    this.controller.abort();
  }

  update(settings: EditorSettings) {
    const { draft, revision } = settings;
    const wasDisabled = this.settings.isDisabled;
    this.settings = settings;
    if (settings.isDisabled !== wasDisabled) this.showEditable();
    this.takeAnswer();
    if (revision < this.revision) return;
    this.revision = revision;
    if (ChatDraft.isSameDraft(draft, this.draft)) this.isWriteWaiting = false;
    // A touch keyboard composes every word, and composes on through a send.
    else if (this.isComposing && this.submitted !== this.draft)
      this.isWriteWaiting = true;
    else this.takeDraft(draft);
  }

  focus() {
    this.root.focus();
    this.showSelection();
  }

  /** Puts `insertion` at the caret, and focuses the editor. */
  insert(insertion: ChatInsertion) {
    this.root.focus({ preventScroll: true });
    this.replace(this.selection, insertion, !isPlainText(insertion));
  }

  /**
   * Puts `insertion` in place of the trigger and the `query` it was picked for.
   * What was typed since stays, after it.
   */
  accept(insertion: ChatInsertion, character: string, query: string) {
    const start = this.triggerStart;
    const range = { start, end: start + character.length + query.length };
    const replaced = ChatDraft.sliceDraft(this.draft, range);
    if (ChatDraft.serialize(replaced) !== character + query) return;
    // The text put in can start with the trigger itself.
    this.dismissedStart = start;
    const typed = Math.max(0, this.selection.end - range.end);
    this.replace(range, insertion, true, typed);
  }

  dismissSuggestions() {
    this.dismissedStart = this.match?.start ?? null;
    this.setMatch(null);
  }

  /** Puts a token's text in its place. */
  expand(id: string) {
    const start = ChatDraft.tokenOffset(this.draft, id);
    const segment = this.segments.get(id);
    if (start === undefined || segment?._tag !== "Token") return;
    this.edit(
      ChatDraft.expandToken(this.draft, id),
      collapsed(start + segment.token.value.length),
      "expand",
    );
  }

  submit() {
    this.read("input");
    if (this.settings.isDisabled || ChatDraft.isEmpty(this.draft)) return;
    this.sent.push(this.draft);
    this.recalled = null;
    this.setMatch(null);
    this.submitted = this.draft;
    this.report.submitted(this.draft);
  }

  private takeAnswer() {
    const suggestions = this.suggestions();
    if (suggestions === "none") this.unmatched = this.match;
    if (suggestions === "pending") return;
    const isEarly =
      this.isEnterEarly && performance.now() - this.matchedAt < EARLY_ENTER_MS;
    this.isEnterEarly = false;
    if (isEarly && suggestions === "rows") this.report.pressed("accept");
  }

  private showEditable() {
    this.root.contentEditable = this.settings.isDisabled ? "false" : "true";
  }

  private write(draft: Draft) {
    for (const segment of draft.segments)
      if (segment._tag === "Token")
        this.segments.set(segment.token.id, segment);
    writeDraft(this.root, draft, this.settings.lookOf);
    for (const chip of this.root.querySelectorAll(`[${TOKEN_ATTRIBUTE}]`))
      chip.id =
        this.settings.chipId + (chip.getAttribute(TOKEN_ATTRIBUTE) ?? "");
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

  /** Selecting in an element focuses it, so without focus this waits for it. */
  private showSelection() {
    this.isCaretWaiting = !this.hasFocus();
    if (!this.isCaretWaiting) writeSelection(this.root, this.selection);
  }

  /** The app's own draft: a rejected edit, a sent message, another text. */
  private takeDraft(draft: Draft) {
    const { previous } = this;
    const isRejection = ChatDraft.isSameDraft(previous.draft, draft);
    const last = this.undoStack.at(-1);
    if (!isRejection) this.undoStack = [];
    else if (last !== undefined && ChatDraft.isSameDraft(last.draft, draft))
      this.undoStack.pop();
    this.redoStack = [];
    this.lastEdit = { kind: "", at: 0 };
    const move = (offset: number) =>
      ChatDraft.moveOffset(this.draft, draft, offset);
    this.selection = isRejection
      ? previous.selection
      : { start: move(this.selection.start), end: move(this.selection.end) };
    this.draft = draft;
    this.previous = { draft, selection: this.selection };
    this.isWriteWaiting = false;
    this.write(draft);
    this.showEmpty();
    this.showSelection();
    this.rematch();
  }

  private remember(kind: string) {
    const at = performance.now();
    const isSameEdit =
      kind !== "" &&
      kind === this.lastEdit.kind &&
      at - this.lastEdit.at < UNDO_GROUP_MS;
    this.lastEdit = { kind, at };
    this.redoStack = [];
    if (isSameEdit && this.undoStack.length > 0) return;
    this.undoStack.push({ draft: this.draft, selection: this.selection });
    if (this.undoStack.length > UNDO_LIMIT) this.undoStack.shift();
  }

  private settle(draft: Draft, selection: Range) {
    this.previous = { draft: this.draft, selection: this.selection };
    this.draft = draft;
    this.selection = selection;
    this.revision += 1;
    this.isWriteWaiting = false;
    this.showEmpty();
    this.report.edited(draft, this.revision);
    this.rematch();
  }

  /** Makes an edit of this session's own, and shows the caret after it. */
  private edit(draft: Draft, selection: Range, kind: string) {
    this.remember(kind);
    this.show({ draft, selection });
  }

  private show({ draft, selection }: Snapshot) {
    this.write(draft);
    this.settle(draft, selection);
    this.showSelection();
    this.scrollToCaret();
  }

  private scrollToCaret() {
    const caret = rectAt(this.root, this.selection.end);
    const box = this.root.getBoundingClientRect();
    if (caret.bottom > box.bottom)
      this.root.scrollTop += caret.bottom - box.bottom;
    else if (caret.top < box.top) this.root.scrollTop += caret.top - box.top;
  }

  /** Takes what the browser did to the element. */
  private read(kind: string) {
    const draft = readDraft(this.root, (id) => this.segments.get(id));
    const selection = readSelection(this.root, draft) ?? this.selection;
    if (ChatDraft.isSameDraft(draft, this.draft)) {
      this.selection = selection;
      return;
    }
    this.remember(kind);
    this.settle(draft, selection);
  }

  private replace(
    range: Range,
    insertion: ChatInsertion,
    isWord: boolean,
    typed = 0,
  ) {
    const segment = isPlainText(insertion)
      ? ChatDraft.textSegment(insertion)
      : ChatDraft.tokenSegment({
          ...insertion,
          id: ChatDraft.freshId("token", new Set(this.segments.keys())),
        });
    this.replaceWith(range, segment, isWord, typed);
  }

  /**
   * `isWord` puts a space after it, unless one is there. The caret goes after
   * it, and after `typed` more.
   */
  private replaceWith(
    range: Range,
    segment: ChatDraft.ChatDraftSegment,
    isWord: boolean,
    typed = 0,
  ) {
    const after = ChatDraft.serialize(
      ChatDraft.sliceDraft(this.draft, {
        start: range.end,
        end: range.end + 1,
      }),
    );
    const hasSpace = /^\s/u.test(after);
    const inserted = ChatDraft.fromSegments([
      segment,
      ChatDraft.textSegment(isWord && !hasSpace ? " " : ""),
    ]);
    const caret =
      range.start +
      ChatDraft.draftLength(inserted) +
      (isWord && hasSpace && typed === 0 ? 1 : 0) +
      typed;
    this.edit(
      ChatDraft.replaceRange(this.draft, range, inserted),
      collapsed(caret),
      "",
    );
  }

  private insertText(text: string) {
    this.replaceWith(this.selection, ChatDraft.textSegment(text), false);
  }

  private step(from: Snapshot[], to: Snapshot[]) {
    const snapshot = from.pop();
    if (snapshot === undefined) return;
    to.push({ draft: this.draft, selection: this.selection });
    this.lastEdit = { kind: "", at: 0 };
    this.show(snapshot);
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
    this.edit(draft, { start: 0, end: ChatDraft.draftLength(draft) }, "");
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

  private setMatch(match: ChatEditorSession["match"]) {
    const isSame =
      match?.character === this.match?.character &&
      match?.query === this.match?.query &&
      match?.start === this.match?.start;
    this.match = match;
    if (!isSame) {
      this.isEnterEarly = false;
      this.matchedAt = performance.now();
    }
    if (match !== null) this.triggerStart = match.start;
    this.placeAnchor();
    if (!isSame)
      this.report.matched(
        match && { character: match.character, query: match.query },
      );
  }

  /** Keeps the anchor on the trigger as the text wraps or scrolls. */
  private placeAnchor() {
    const anchor = this.root.ownerDocument.querySelector<HTMLElement>(
      `[id="${this.settings.anchorId}"]`,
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
    const { match, unmatched } = this;
    const { answered } = this.settings;
    if (match === null) return "closed";
    if (
      answered?.character !== match.character ||
      answered.query !== match.query
    ) {
      // More after a query without rows is prose, and Enter sends it.
      const isProse =
        match.start === unmatched?.start &&
        match.character === unmatched.character &&
        match.query.startsWith(unmatched.query);
      return isProse ? "none" : "pending";
    }
    return answered.rows > 0 ? "rows" : "none";
  }

  private canOpen(id: string) {
    const segment = this.segments.get(id);
    return (
      segment?._tag === "Token" &&
      (this.settings.opens === "all" || segment.isPastedText === true)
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
      .find(({ id }) => this.canOpen(id))?.id;
  }

  private act(action: ChatKeyAction) {
    switch (action) {
      case "wait": {
        return;
      }
      case "accept":
      case "next":
      case "previous": {
        this.report.pressed(action);
        return;
      }
      case "undo": {
        this.step(this.undoStack, this.redoStack);
        return;
      }
      case "redo": {
        this.step(this.redoStack, this.undoStack);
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
      isBesideToken: this.tokenBeside() !== undefined,
    });
  }

  private onKeyDown(event: KeyboardEvent) {
    this.takeSelection();
    const action = this.actionFor({
      key: event.key,
      shift: event.shiftKey,
      alt: event.altKey,
      mod: isApple() ? event.metaKey : event.ctrlKey,
      // Safari ends the composition before the key that ended it.
      // oxlint-disable-next-line typescript/no-deprecated -- no other property says so
      isComposing: this.isComposing || event.keyCode === 229,
    });
    if (action === undefined) return;
    event.preventDefault();
    if (action === "wait" && event.key === "Enter") this.isEnterEarly = true;
    this.act(action);
  }

  private onBeforeInput(event: InputEvent) {
    const { inputType } = event;
    if (inputType === "historyUndo" || inputType === "historyRedo") {
      event.preventDefault();
      this.act(inputType === "historyUndo" ? "undo" : "redo");
      return;
    }
    if (inputType.startsWith("format")) {
      event.preventDefault();
      return;
    }
    if (inputType === "insertFromDrop") {
      event.preventDefault();
      const [place] = event.getTargetRanges();
      if (place !== undefined)
        this.root.ownerDocument
          .getSelection()
          ?.collapse(place.startContainer, place.startOffset);
      this.takeSelection();
      this.insertText(event.dataTransfer?.getData("text/plain") ?? "");
      return;
    }
    if (this.isComposing || !event.cancelable) return;
    if (inputType === "insertParagraph" || inputType === "insertLineBreak") {
      // Only a touch keyboard's Enter gets here: `onKeyDown` takes the others.
      event.preventDefault();
      this.takeSelection();
      const action = this.actionFor({
        key: "Enter",
        shift: inputType === "insertLineBreak",
        alt: false,
        mod: false,
        isComposing: false,
      });
      if (action !== undefined) this.act(action);
      return;
    }
    const isBackward = inputType === "deleteContentBackward";
    if (!isBackward && inputType !== "deleteContentForward") return;
    this.takeSelection();
    const { start, end } = this.selection;
    const range = isBackward
      ? { start: start - 1, end: start }
      : { start, end: start + 1 };
    const isToken =
      start === end &&
      ChatDraft.tokensOf(ChatDraft.sliceDraft(this.draft, range)).length > 0;
    if (!isToken) return;
    event.preventDefault();
    this.remove(range);
  }

  private remove(range: Range) {
    this.edit(
      ChatDraft.replaceRange(this.draft, range, ChatDraft.emptyDraft),
      collapsed(range.start),
      "",
    );
  }

  private onPaste(event: ClipboardEvent) {
    event.preventDefault();
    const { clipboardData } = event;
    const text = (clipboardData?.getData("text/plain") ?? "").replaceAll(
      /\r\n?/gu,
      "\n",
    );
    const files = [...(clipboardData?.files ?? [])];
    if (text === "") {
      if (files.length > 0) this.report.pastedFiles(files);
      return;
    }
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
      true,
    );
  }

  private onCopy(event: ClipboardEvent) {
    this.takeSelection();
    const { start, end } = this.selection;
    if (start === end) return;
    event.preventDefault();
    event.clipboardData?.setData(
      "text/plain",
      ChatDraft.serialize(ChatDraft.sliceDraft(this.draft, this.selection)),
    );
    if (event.type === "cut") this.remove(this.selection);
  }

  private takeSelection() {
    if (!this.hasFocus() || this.isCaretWaiting) return;
    this.selection = readSelection(this.root, this.draft) ?? this.selection;
  }

  private onSelectionChange() {
    if (this.isComposing || !this.hasFocus()) return;
    const { start, end } = this.selection;
    this.takeSelection();
    if (start === this.selection.start && end === this.selection.end) return;
    this.lastEdit = { kind: "", at: 0 };
    this.rematch();
  }

  private openChip(target: EventTarget | null) {
    const chip =
      target instanceof Element
        ? target.closest(`[${TOKEN_ATTRIBUTE}]`)
        : undefined;
    const id = chip?.getAttribute(TOKEN_ATTRIBUTE) ?? undefined;
    if (id === undefined || !this.canOpen(id)) return;
    const at = ChatDraft.tokenOffset(this.draft, id);
    if (at === undefined) return;
    this.selection = collapsed(at + 1);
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
      this.read(inputType);
    });
    on("compositionstart", () => {
      this.isComposing = true;
    });
    on("compositionend", () => {
      this.isComposing = false;
      this.read("insertCompositionText");
      if (this.isWriteWaiting) this.takeDraft(this.settings.draft);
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
      // A browser would put the caret at the start when focus comes back.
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
