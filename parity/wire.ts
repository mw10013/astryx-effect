import * as Schema from "effect/Schema";

/**
 * The driver forces hover and active through CDP, combining active with hover
 * as a mouse press does. Real keyboard focus runs focus handlers and lets
 * the browser apply focus-within on both pages.
 */
export const PseudoState = Schema.Literals([
  "hover",
  "focus-visible",
  "active",
]);
export type PseudoState = typeof PseudoState.Type;

/**
 * `target` is the accessible name of the control the state lands on, unique
 * in the case, which both sides share whatever their DOM and roles. A focus
 * target is the control Tab reaches.
 */
export const CaseState = Schema.Struct({
  pseudo: PseudoState,
  target: Schema.String,
  /**
   * The state opens a popover or a modal dialog, which the screenshot waits
   * for.
   */
  opensPopover: Schema.optional(Schema.Boolean),
  /** A key pressed on the focused target, such as Enter to open a select. */
  key: Schema.optional(Schema.String),
  /** A right click at the focused target's center, to open a context menu. */
  rightClick: Schema.optional(Schema.Boolean),
  /**
   * The accessible name of a control in the popover the state opens, which
   * then takes keyboard focus, as a keyboard user tabs to it.
   */
  focusInside: Schema.optional(Schema.String),
});
export type CaseState = typeof CaseState.Type;

/**
 * A real pointer resting in the case's box, `x` and `y` pixels from its top
 * left corner, for a component that reads pointer events, such as a chart's
 * hover, which a forced `:hover` never sends.
 */
export const PointerState = Schema.Struct({
  pointer: Schema.Struct({ x: Schema.Number, y: Schema.Number }),
  /** The pointer opens a popover, which the screenshot waits for. */
  opensPopover: Schema.optional(Schema.Boolean),
});
export type PointerState = typeof PointerState.Type;

const Keys = Schema.NonEmptyArray(Schema.NonEmptyString);

/**
 * The differences between the two sides that a user can see and the port
 * keeps. `differences` holds the key of each, one entry for each time it
 * occurs, and `scripts/parity.ts` prints them ready to copy. A case fails on a
 * difference that no entry covers, and on an entry that covers none.
 * `maxPatchPixels` goes with a `pictures differ` entry and only with one: the
 * pixels of the patches the pictures show, with room to spare. `on` keeps the
 * declaration to one system, for a difference only its fonts show. A case that
 * keeps one behavior on both, with other keys in each system's fonts, lists
 * each system's keys, and a run reads its own list.
 */
export const ExpectedDiff = Schema.Struct({
  reason: Schema.NonEmptyString,
  differences: Schema.Union([
    Keys,
    Schema.Struct({ darwin: Keys, linux: Keys }),
  ]),
  lightDifferences: Schema.optional(Keys),
  maxPatchPixels: Schema.optional(Schema.Number),
  on: Schema.optional(Schema.Literals(["darwin", "linux"])),
}).check(
  Schema.makeFilter(({ differences, lightDifferences, maxPatchPixels }) =>
    [
      "linux" in differences
        ? [...differences.darwin, ...differences.linux]
        : differences,
      lightDifferences,
    ].every(
      (keys) =>
        keys === undefined ||
        keys.some((key) => key.endsWith(": pictures differ")) ===
          (maxPatchPixels !== undefined),
    )
      ? undefined
      : "maxPatchPixels goes with a `pictures differ` entry, and only with one",
  ),
);
export type ExpectedDiff = typeof ExpectedDiff.Type;

export const decodeState = Schema.decodeUnknownEffect(
  Schema.fromJsonString(Schema.Union([CaseState, PointerState])),
);
export const decodeCases = Schema.decodeUnknownEffect(
  Schema.fromJsonString(
    Schema.NonEmptyArray(
      Schema.Struct({
        id: Schema.NonEmptyString,
        isModal: Schema.Boolean,
        viewport: Schema.NullOr(Schema.Number),
        expectedDiff: Schema.NullOr(ExpectedDiff),
        drawsNothing: Schema.Boolean,
        folders: Schema.Array(Schema.String),
      }),
    ),
  ),
);
