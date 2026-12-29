/**
 * Whose text a composer's editor holds. A person's edit shows at once and waits
 * for the app's answer, and the app can keep it, refuse it, or write a draft of
 * its own. This says which, and what each does to undo.
 */

import {
  type ChatDraft,
  type ChatDraftRange,
  draftLength,
  isSameDraft,
  moveRange,
  replaceRange,
} from "./chatDraft.ts";

export interface EditorText {
  readonly draft: ChatDraft;
  readonly selection: ChatDraftRange;
}

export interface EditorState extends EditorText {
  readonly interim?: {
    readonly utterance: string;
    readonly range: ChatDraftRange;
    readonly replaced: ChatDraft;
  };
  readonly undo: readonly EditorText[];
  readonly redo: readonly EditorText[];
}

const UNDO_LIMIT = 200;

export const newState = (text: EditorText): EditorState => ({
  ...text,
  undo: [],
  redo: [],
});

/** Undo and redo only remember settled words. */
const textOf = ({ draft, selection, interim }: EditorState): EditorText => {
  if (!interim) return { draft, selection };
  const { range, replaced } = interim;
  const end = range.start + draftLength(replaced);
  const move = (offset: number) =>
    offset <= range.start ? offset : end + Math.max(0, offset - range.end);
  return {
    draft: replaceRange(draft, range, replaced),
    selection: { start: move(selection.start), end: move(selection.end) },
  };
};

export const withdrawn = (state: EditorState): EditorState => ({
  ...textOf(state),
  undo: state.undo,
  redo: state.redo,
});

export const committed = (
  state: EditorState,
  text: EditorText,
): EditorState => ({
  draft: text.draft,
  selection: text.selection,
  undo: [...state.undo, textOf(state)].slice(-UNDO_LIMIT),
  redo: [],
});

/** `isNewStep` keeps the text before the edit for undo. */
export const edited = (
  state: EditorState,
  text: EditorText,
  isNewStep: boolean,
): EditorState => {
  const next =
    isNewStep || state.undo.length === 0
      ? committed(state, text)
      : { ...text, undo: state.undo, redo: [] };
  if (!state.interim) return next;
  const range = moveRange(state.draft, text.draft, state.interim.range);
  return range ? { ...next, interim: { ...state.interim, range } } : next;
};

export const undone = (state: EditorState): EditorState | undefined => {
  if (state.interim) return withdrawn(state);
  const text = state.undo.at(-1);
  return (
    text && {
      ...text,
      undo: state.undo.slice(0, -1),
      redo: [...state.redo, textOf(state)],
    }
  );
};

export const redone = (state: EditorState): EditorState | undefined => {
  const text = state.redo.at(-1);
  return (
    text && {
      ...text,
      undo: [...state.undo, textOf(state)],
      redo: state.redo.slice(0, -1),
    }
  );
};

export type AppAnswer =
  | { readonly _tag: "Kept" }
  /** The state to go back to, with the undo it had. */
  | { readonly _tag: "Refused"; readonly state: EditorState }
  | { readonly _tag: "Rewritten" };

/**
 * What the app's `draft` says of `states`: the one it answered last, then one
 * for each edit since. After a send every other draft is the app's own, even
 * one that was there before.
 */
export const answerOf = (
  states: readonly EditorState[],
  draft: ChatDraft,
  isSent: boolean,
): AppAnswer => {
  const at = states.findLastIndex((state) => isSameDraft(state.draft, draft));
  const state = states[at];
  if (at === states.length - 1) return { _tag: "Kept" };
  return state === undefined || isSent
    ? { _tag: "Rewritten" }
    : { _tag: "Refused", state };
};
