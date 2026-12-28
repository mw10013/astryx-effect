export type ChatKeyAction =
  | "accept"
  | "next"
  | "previous"
  | "wait"
  | "dismiss"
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
  readonly controlOrCommand: boolean;
  /** Command on Apple devices, Control on others. */
  readonly platformModifier: boolean;
  readonly isComposing: boolean;
}

export interface ChatKeyState {
  /** `pending` until the app answers; `none` when Enter should send. */
  readonly suggestions: "closed" | "pending" | "rows" | "none";
  readonly submitOnEnter: "always" | "never";
  readonly canRecallOlder: boolean;
  readonly canRecallNewer: boolean;
  readonly isBesideOpenableToken: boolean;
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
  // The list closes itself once it shows an answer.
  if (key === "Escape" && !isShowing) return "dismiss";
  return undefined;
};

/** `undefined` leaves the key to the browser. */
export const actionForKey = (
  input: ChatKey,
  state: ChatKeyState,
): ChatKeyAction | undefined => {
  const { key, shift, alt, controlOrCommand, platformModifier, isComposing } =
    input;
  if (isComposing) return undefined;
  if (!controlOrCommand && !alt) {
    const action = suggestionKey(input, state.suggestions);
    if (action !== undefined) return action;
  }
  if (platformModifier && !alt) {
    if (key.toLowerCase() === "z") return shift ? "redo" : "undo";
    if (key.toLowerCase() === "y" && !shift) return "redo";
  }
  if (key === "ArrowDown" && alt && state.isBesideOpenableToken)
    return "open-token";
  if (!controlOrCommand && !alt && !shift) {
    if (key === "ArrowUp" && state.canRecallOlder) return "older";
    if (key === "ArrowDown" && state.canRecallNewer) return "newer";
  }
  if (key !== "Enter") return undefined;
  if (controlOrCommand) return "send";
  return shift || alt || state.submitOnEnter === "never" ? "newline" : "send";
};
