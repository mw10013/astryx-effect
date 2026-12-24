import * as Effect from "effect/Effect";
import * as Equal from "effect/Equal";
import * as Command from "effect/ui/Command";
import type * as Component from "effect/ui/Component";

const AfterDraw = Command.make(
  "ReportEntryError.AfterDraw",
  {},
  () => Effect.yieldNow,
);

/**
 * `now` is for an edit: the press on a submit button may come before the next
 * task. `afterDraw` is for the app's change of the props, which reaches the
 * field during a draw, and sends `drew` once the app's `update` may run.
 */
export const reportEntryError = <
  Model extends { readonly reportedError: Error | null },
  Message,
  Events,
  Props,
  Error,
>(options: {
  readonly errorOf: (model: Model, props: Props) => Error | null;
  readonly changed: (error: Error | null) => Events;
  readonly drew: Message;
}) => {
  type Step = Component.Step<Model, Message, Events>;
  const isReported = (step: Step, props: Props) =>
    Equal.equals(options.errorOf(step.model, props), step.model.reportedError);
  return {
    now: (step: Step, props: Props) => {
      if (isReported(step, props)) return step;
      const error = options.errorOf(step.model, props);
      return step
        .set({ ...step.model, reportedError: error })
        .emit(options.changed(error));
    },
    afterDraw: (step: Step, props: Props) =>
      isReported(step, props)
        ? step
        : step.run(AfterDraw.make().pipe(Command.as(options.drew))),
  };
};

interface Limits {
  readonly min?: unknown;
  readonly max?: unknown;
  readonly dateConstraints?: unknown;
  readonly readOnly?: unknown;
  readonly disabled?: unknown;
}

export const hasSameLimits = (a: Limits, b: Limits) =>
  Equal.equals(a.min, b.min) &&
  Equal.equals(a.max, b.max) &&
  Equal.equals(a.dateConstraints, b.dateConstraints) &&
  a.readOnly === b.readOnly &&
  a.disabled === b.disabled;
