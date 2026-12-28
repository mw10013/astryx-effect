/** Astryx's name for a long paste: `240 chars`, or `3 lines, 302 chars`. */
export const pastedTextLabel = (text: string): string => {
  const lines = text.split("\n").length;
  const characters = `${String(text.length)} chars`;
  return lines === 1 ? characters : `${String(lines)} lines, ${characters}`;
};
