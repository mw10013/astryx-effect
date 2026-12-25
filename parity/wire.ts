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

/**
 * A difference between the two sides that a user can see, on every machine,
 * and the port keeps, with its #51 rule: `scripts/parity.ts` reports the case
 * with its reason, and notes it when the two sides match, so a declaration
 * that outlives its difference shows. `isBug` marks one the port should fix.
 * `linuxMaxPixels` is for one only Linux's fonts show: it expects up to that
 * many differing pixels there, and nothing on any other platform.
 */
export const ExpectedDiff = Schema.Struct({
  reason: Schema.String,
  isBug: Schema.optional(Schema.Boolean),
  linuxMaxPixels: Schema.optional(Schema.Number),
});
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
        folders: Schema.Array(Schema.String),
      }),
    ),
  ),
);
