export const hasNewLastMessage = (
  previousIds: readonly string[],
  ids: readonly string[],
): boolean => {
  const last = ids.at(-1);
  return (
    previousIds.length > 0 && last !== undefined && !previousIds.includes(last)
  );
};
