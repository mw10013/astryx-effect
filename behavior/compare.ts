import type { Snapshot, Trace } from "./trace.ts";

export interface Difference {
  readonly step: number;
  readonly what: string;
  readonly effect: unknown;
  readonly astryx: unknown;
}

const seenIn = (snapshot: Snapshot) => ({
  shown: snapshot.shown,
  stored: snapshot.stored,
  layers: snapshot.layers,
  focus: snapshot.focus.on,
  submits: snapshot.submits,
});

export const firstDifference = (
  effect: Trace,
  astryx: Trace,
): Difference | undefined => {
  for (const [index, ours] of effect.snapshots.entries()) {
    const theirs = astryx.snapshots[index];
    if (theirs === undefined) return undefined;
    const right: Readonly<Record<string, unknown>> = seenIn(theirs);
    for (const [what, value] of Object.entries(seenIn(ours))) {
      if (JSON.stringify(value) !== JSON.stringify(right[what])) {
        return {
          step: index - 1,
          what,
          effect: value,
          astryx: right[what],
        };
      }
    }
  }
  return undefined;
};
