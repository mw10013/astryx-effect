/** What a change of a conversation's message ids means to its reader. */

export interface ChatMessageIds {
  readonly conversationId?: string | undefined;
  /** In the order they are drawn. */
  readonly messageIds: readonly string[];
}

/**
 * `opened`: another conversation, or the first messages of this one.
 * `appended`: a new message after the last one that stayed. Messages added
 * above or taken away, and the last message growing, are neither.
 */
export const chatMessagesChange = (
  previous: ChatMessageIds,
  next: ChatMessageIds,
): "opened" | "appended" | undefined => {
  if (
    next.conversationId !== previous.conversationId ||
    (previous.messageIds.length === 0 && next.messageIds.length > 0)
  )
    return "opened";
  const known = new Set(previous.messageIds);
  const last = next.messageIds.at(-1);
  return last === undefined || known.has(last) ? undefined : "appended";
};
