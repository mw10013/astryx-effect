import * as Effect from "effect/Effect";
import * as Queue from "effect/Queue";
import * as Stream from "effect/Stream";

/** A gesture at work on an element, which `stop` leaves as it was. */
export interface Gesture<Args> {
  readonly update: (args: Args) => void;
  readonly stop: () => void;
}

/** What a gesture sends while the stream runs, following a mount's args. */
export const gestureStream = <Node, Args, Event>(
  node: Node,
  args: Args,
  changes: Stream.Stream<Args>,
  start: (
    node: Node,
    args: Args,
    send: (event: Event) => void,
  ) => Gesture<Args>,
): Stream.Stream<Event> =>
  Stream.callback<Event>(
    Effect.fnUntraced(function* (queue) {
      const gesture = yield* Effect.acquireRelease(
        Effect.sync(() =>
          start(node, args, (event) => {
            Queue.offerUnsafe(queue, event);
          }),
        ),
        ({ stop }) => Effect.sync(stop),
      );
      yield* changes.pipe(
        Stream.runForEach((next) =>
          Effect.sync(() => {
            gesture.update(next);
          }),
        ),
        Effect.forkScoped,
      );
    }),
  );
