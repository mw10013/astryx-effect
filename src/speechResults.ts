/** What a browser's list of speech results says, as one text per utterance. */

export interface SpeechResult extends ArrayLike<{
  readonly transcript: string;
}> {
  readonly isFinal: boolean;
}

export interface HeardWords {
  readonly utterance: number;
  readonly text: string;
  readonly isFinal: boolean;
}

/**
 * What to report of `results`, whose first `settled` were reported as final. A
 * browser may split what it is still unsure of over several results, which are
 * one utterance here.
 */
export const readResults = (
  results: readonly SpeechResult[],
  settled: number,
  hadInterim = false,
): { readonly settled: number; readonly heard: readonly HeardWords[] } => {
  const textOf = (result: SpeechResult) => result[0]?.transcript ?? "";
  const rest = results.slice(settled);
  const open = rest.findIndex(({ isFinal }) => !isFinal);
  const finals = open === -1 ? rest : rest.slice(0, open);
  const next = settled + finals.length;
  const interim = rest.slice(finals.length).map(textOf).join("");
  return {
    settled: next,
    heard: [
      ...finals.map((result, index) => ({
        utterance: settled + index,
        text: textOf(result),
        isFinal: true,
      })),
      ...(interim === "" && !(hadInterim && next === settled)
        ? []
        : [{ utterance: next, text: interim, isFinal: false }]),
    ],
  };
};
