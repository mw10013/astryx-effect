/**
 * Whether a case passes: what its two icon sets showed, against what it
 * declares.
 */
import * as Data from "effect/Data";

import type { ExpectedDiff } from "#parity/wire.ts";

import { type Difference, keyOf, messageOf } from "./parity-facts/compare.ts";
import type { Side, Step } from "./parity-page.ts";

/** What one case showed with one icon set. */
export type Outcome = Data.TaggedEnum<{
  NotReached: {
    readonly side: Side;
    readonly step: Step;
    readonly cause: unknown;
  };
  /** The check threw while it compared the case. */
  CheckBroke: { readonly cause: unknown };
  Compared: {
    readonly compared: number;
    /** The facts each side draws. */
    readonly drawn: Readonly<Record<Side, number>>;
    readonly differences: readonly Difference[];
    readonly patchPixels: number;
    readonly pageErrors: readonly {
      readonly side: Side;
      readonly message: string;
    }[];
    readonly unread: readonly {
      readonly side: Side;
      readonly what: string;
    }[];
  };
}>;
export const Outcome = Data.taggedEnum<Outcome>();

export type Failure = Data.TaggedEnum<{
  // The first four can't be declared away.
  NotReached: {
    readonly side: Side;
    readonly step: Step;
    readonly cause: unknown;
  };
  CheckBroke: { readonly cause: unknown };
  PageError: { readonly side: Side; readonly message: string };
  Unread: { readonly side: Side; readonly what: string };
  Undeclared: { readonly difference: Difference };
  PatchGrew: { readonly pixels: number; readonly most: number };
  /** Declared, but it no longer occurs. */
  Gone: { readonly key: string };
  NothingDrawn: object;
  SomethingDrawn: { readonly side: Side; readonly things: number };
}>;
export const Failure = Data.taggedEnum<Failure>();

export const describeFailure = Failure.$match({
  NotReached: ({ side, step }) => `${side} never reached its state: ${step}`,
  CheckBroke: ({ cause }) => `the check broke: ${String(cause)}`,
  PageError: ({ side, message }) => `${side}: page error: ${message}`,
  Unread: ({ side, what }) => `${side}: could not read the color ${what}`,
  Undeclared: ({ difference }) => messageOf(difference),
  PatchGrew: ({ pixels, most }) =>
    `the patch grew: ${String(pixels)} pixels, over the declared ${String(most)}`,
  Gone: ({ key }) => `declared, but it no longer occurs: ${key}`,
  NothingDrawn: () => "compared nothing",
  SomethingDrawn: ({ side, things }) =>
    `${side} draws ${String(things)} thing${things === 1 ? "" : "s"} in a case that draws nothing`,
});

/** What a case declares of itself. */
export interface Declared {
  readonly expectedDiff: ExpectedDiff | null;
  readonly drawsNothing?: boolean | undefined;
}

/** The case's declaration, if it counts on this system. */
export const declarationFor = (
  { expectedDiff }: Declared,
  platform: NodeJS.Platform,
) =>
  expectedDiff !== null &&
  (expectedDiff.on === undefined || expectedDiff.on === platform)
    ? expectedDiff
    : undefined;

export const judge = ({
  item,
  platform,
  neutral,
  marker,
}: {
  readonly item: Declared;
  readonly platform: NodeJS.Platform;
  readonly neutral: Outcome;
  readonly marker: Outcome;
}): readonly Failure[] => {
  const declared = declarationFor(item, platform);
  const { drawsNothing } = item;
  const entries = Map.groupBy(declared?.differences ?? [], (key) => key);
  /** How often either icon set used each key. */
  const used = new Map<string, number>();

  const judgeOne = Outcome.$match({
    NotReached: ({ side, step, cause }): readonly Failure[] => [
      Failure.NotReached({ side, step, cause }),
    ],
    CheckBroke: ({ cause }): readonly Failure[] => [
      Failure.CheckBroke({ cause }),
    ],
    Compared: (outcome): readonly Failure[] => {
      const taken = new Map<string, number>();
      const undeclared = outcome.differences.filter((difference) => {
        const key = keyOf(difference);
        const count = taken.get(key) ?? 0;
        if (count >= (entries.get(key)?.length ?? 0)) return true;
        taken.set(key, count + 1);
        used.set(key, Math.max(used.get(key) ?? 0, count + 1));
        return false;
      });
      const most = declared?.maxPatchPixels;
      return [
        ...outcome.pageErrors.map((error) => Failure.PageError(error)),
        ...outcome.unread.map((unread) => Failure.Unread(unread)),
        ...undeclared.map((difference) => Failure.Undeclared({ difference })),
        ...(most !== undefined && outcome.patchPixels > most
          ? [Failure.PatchGrew({ pixels: outcome.patchPixels, most })]
          : []),
        ...(drawsNothing === true
          ? (["astryx", "effect"] as const)
              .filter((side) => outcome.drawn[side] > 0)
              .map((side) =>
                Failure.SomethingDrawn({ side, things: outcome.drawn[side] }),
              )
          : outcome.compared === 0
            ? [Failure.NothingDrawn()]
            : []),
      ];
    },
  });

  const first = judgeOne(neutral);
  // A failure both icon sets show is listed once, but a key that one set shows
  // twice stays twice.
  const listed = Map.groupBy(first, describeFailure);
  const second = judgeOne(marker).filter((failure) => {
    const same = listed.get(describeFailure(failure));
    return same === undefined || same.pop() === undefined;
  });
  // "No longer occurs" is a claim about both icon sets.
  const gone =
    Outcome.$is("Compared")(neutral) && Outcome.$is("Compared")(marker)
      ? [...entries].flatMap(([key, { length }]) =>
          Array.from({ length: length - (used.get(key) ?? 0) }, () =>
            Failure.Gone({ key }),
          ),
        )
      : [];
  return [...first, ...second, ...gone];
};
