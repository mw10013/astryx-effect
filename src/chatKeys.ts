/** What a key press in a composer's editor does. */

export type ChatKeyAction =
  | "accept"
  | "next"
  | "previous"
  | "wait"
  | "undo"
  | "redo"
  | "older"
  | "newer"
  | "open-token"
  | "send"
  | "newline";

export interface ChatKey {
  readonly key: string;
  readonly shift: boolean;
  readonly alt: boolean;
  /** Control, or Command on a Mac. */
  readonly mod: boolean;
  readonly isComposing: boolean;
}

export interface ChatKeyState {
  /**
   * What the suggestions show: `pending` until the app answers the query, and
   * `none` for an answer without rows.
   */
  readonly suggestions: "closed" | "pending" | "rows" | "none";
  readonly submitOnEnter: "always" | "never";
  readonly canRecallOlder: boolean;
  readonly canRecallNewer: boolean;
  /** Whether the caret is next to a token that opens. */
  readonly isBesideToken: boolean;
}

const suggestionKey = (
  { key, shift }: ChatKey,
  suggestions: ChatKeyState["suggestions"],
): ChatKeyAction | undefined => {
  if (suggestions !== "rows" && suggestions !== "pending") return undefined;
  const isShowing = suggestions === "rows";
  if (key === "ArrowDown") return isShowing ? "next" : "wait";
  if (key === "ArrowUp") return isShowing ? "previous" : "wait";
  if (key === "Enter" && !shift) return isShowing ? "accept" : "wait";
  if (key === "Tab" && !shift) return isShowing ? "accept" : undefined;
  return undefined;
};

/**
 * The action for a key, or `undefined` for one the browser handles: first an
 * input method, then the suggestions, history, and last send or a new line.
 */
export const actionForKey = (
  input: ChatKey,
  state: ChatKeyState,
): ChatKeyAction | undefined => {
  const { key, shift, alt, mod, isComposing } = input;
  if (isComposing) return undefined;
  if (!mod && !alt) {
    const action = suggestionKey(input, state.suggestions);
    if (action !== undefined) return action;
  }
  if (mod && !alt && key.toLowerCase() === "z") return shift ? "redo" : "undo";
  if (mod && !alt && !shift && key.toLowerCase() === "y") return "redo";
  if (key === "ArrowDown" && alt && state.isBesideToken) return "open-token";
  if (!mod && !alt && !shift) {
    if (key === "ArrowUp" && state.canRecallOlder) return "older";
    if (key === "ArrowDown" && state.canRecallNewer) return "newer";
  }
  if (key !== "Enter") return undefined;
  if (mod) return "send";
  return shift || alt || state.submitOnEnter === "never" ? "newline" : "send";
};
