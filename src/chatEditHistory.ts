/**
 * Whose text a composer's editor holds. A person's edit shows at once and waits
 * for the app's answer, and the app can keep it, refuse it, or write a draft of
 * its own. This says which, and what each does to undo.
 */

import {
  type ChatDraft,
  type ChatDraftRange,
  isSameDraft,
} from "./chatDraft.ts";

export interface EditorText {
  readonly draft: ChatDraft;
  readonly selection: ChatDraftRange;
}

export interface EditorState extends EditorText {
  readonly undo: readonly EditorText[];
  readonly redo: readonly EditorText[];
}

const UNDO_LIMIT = 200;

export const newState = (text: EditorText): EditorState => ({
  ...text,
  undo: [],
  redo: [],
});

const textOf = ({ draft, selection }: EditorState): EditorText => ({
  draft,
  selection,
});

/** `isNewStep` keeps the text before the edit for undo. */
export const edited = (
  state: EditorState,
  text: EditorText,
  isNewStep: boolean,
): EditorState => ({
  ...text,
  undo:
    isNewStep || state.undo.length === 0
      ? [...state.undo, textOf(state)].slice(-UNDO_LIMIT)
      : state.undo,
  redo: [],
});

export const undone = (state: EditorState): EditorState | undefined => {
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
