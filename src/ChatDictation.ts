/**
 * Dictation for a chat, without a look: Astryx's `useChatDictation`, whose look
 * is `ChatDictationButton`. It listens with the `SpeechRecognition` service.
 *
 * The app passes each `Dictated` event's words to `WriteToChatComposer`, or
 * reads them. Taking the component away ends the dictation silently.
 *
 * Left out: `transformTranscript`, since the app has each event's words;
 * `rawBands`, for debugging; and `audioContext`, which belongs to the service.
 */

import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Queue from "effect/Queue";
import * as Schedule from "effect/Schedule";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Command from "effect/ui/Command";
import * as Component from "effect/ui/Component";
import * as Html from "effect/ui/html/Html";
import * as Mount from "effect/ui/Mount";
import * as Renderer from "effect/ui/Renderer";
import * as Subscription from "effect/ui/Subscription";
import * as UiSchema from "effect/ui/UiSchema";

import { ChatWords } from "./chatWords.ts";
import { LOCALE } from "./locale.ts";
import { isLoud, LOUDNESS_READS } from "./soundLevels.ts";
import {
  SpeechEvent,
  type SpeechOptions,
  SpeechRecognition,
} from "./SpeechRecognition.ts";

export { ChatWords } from "./chatWords.ts";

export const ChatDictationEvents = UiSchema.TaggedEnum({
  Started: {},
  /**
   * Words heard, or what becomes of the last ones. What is said loudly for a
   * while is in capitals.
   */
  Dictated: { words: ChatWords },
  ChangedSpeaking: { isSpeaking: Schema.Boolean },
  /** `message` can be shown; `error` is the browser's, such as `not-allowed`. */
  Failed: { error: Schema.String, message: Schema.String },
  /**
   * Dictation is over, also when it was cancelled before it started. Not told
   * when the component is taken away.
   */
  Ended: {},
});

const Action = Schema.Literals(["start", "stop", "cancel"]);
type Action = typeof Action.Type;

type Control = (action: Action) => void;

const controls = new WeakMap<Element, Deferred.Deferred<Control>>();

const controlOf = (button: Element) => {
  const known = controls.get(button);
  if (known !== undefined) return known;
  const control = Deferred.makeUnsafe<Control>();
  controls.set(button, control);
  return control;
};

const TakeControl = Mount.makeStream(
  "ChatDictation.TakeControl",
  {},
  (button: HTMLElement) =>
    Stream.callback<Action>((queue) =>
      Effect.acquireRelease(
        Deferred.succeed(controlOf(button), (action) => {
          Queue.offerUnsafe(queue, action);
        }),
        () => Effect.sync(() => controls.delete(button)),
      ),
    ),
);

/**
 * Starts, stops or cancels the dictation whose `buttonRef` is `ref`. `stop`
 * keeps the words heard so far; `cancel` drops the ones not yet final.
 */
export const ControlChatDictation = Command.make(
  "ChatDictation.Control",
  { args: { ref: Renderer.Ref, action: Action } },
  ({ ref, action }) =>
    Effect.gen(function* () {
      const refs = yield* Renderer.Refs;
      const button = yield* refs.lookup(ref);
      if (Option.isNone(button)) return Component.noop;
      const control = yield* Deferred.await(controlOf(button.value as Element));
      control(action);
      return Component.noop;
    }),
);

const Stop = Command.make(
  "ChatDictation.Stop",
  { args: { session: Schema.String } },
  ({ session }) =>
    Effect.gen(function* () {
      const speech = yield* SpeechRecognition;
      yield* speech.stop(session);
      return Component.noop;
    }),
);

const PlaySound = Command.make(
  "ChatDictation.PlaySound",
  { args: { sound: Schema.Literals(["start", "stop"]) } },
  ({ sound }) =>
    Effect.gen(function* () {
      const speech = yield* SpeechRecognition;
      yield* speech.playSound(sound);
      return Component.noop;
    }),
);

const FRAME = "16 millis";

/**
 * Keeps `--_dictation-band-0` to `-4` and `--_dictation-volume` on an element
 * at the microphone's levels, each from `0` to `1`.
 */
const ShowLevels = Mount.make(
  "ChatDictation.ShowLevels",
  { args: { session: Schema.String } },
  (element: HTMLElement, { session }) =>
    Effect.gen(function* () {
      const speech = yield* SpeechRecognition;
      yield* Effect.forkScoped(
        speech.levels(session).pipe(
          Effect.tap(({ volume, bands }) =>
            Effect.sync(() => {
              element.style.setProperty("--_dictation-volume", String(volume));
              for (const [index, band] of bands.entries())
                element.style.setProperty(
                  `--_dictation-band-${String(index)}`,
                  String(band),
                );
            }),
          ),
          Effect.repeat(Schedule.spaced(FRAME)),
        ),
      );
      return Component.noop;
    }),
);

/** What `options` hears, with what is said loudly in capitals, as Astryx's. */
const listen = (options: SpeechOptions) =>
  Stream.unwrap(
    Effect.gen(function* () {
      const speech = yield* SpeechRecognition;
      let volumes: readonly number[] = [];
      yield* Effect.forkScoped(
        speech.levels(options.session).pipe(
          Effect.tap(({ volume }) =>
            Effect.sync(() => {
              volumes = [...volumes, volume].slice(-LOUDNESS_READS);
            }),
          ),
          Effect.repeat(Schedule.spaced(FRAME)),
        ),
      );
      return speech.listen(options).pipe(
        Stream.map((event) =>
          event._tag === "Heard" && isLoud(volumes)
            ? SpeechEvent.Heard({
                ...event,
                // oxlint-disable-next-line astryx/locale -- the language spoken
                text: event.text.toLocaleUpperCase(options.lang),
              })
            : event,
        ),
      );
    }),
  );

const ChatDictationMessage = UiSchema.TaggedEnum({
  FoundSupport: { isSupported: Schema.Boolean },
  Pressed: {},
  Controlled: { action: Action },
  Reported: { session: Schema.String, event: SpeechEvent },
  Finished: { session: Schema.String },
});

const Button = Html.ref("AstryxChatDictation.button", "button");

export const ChatDictation = Html.component({
  name: "AstryxChatDictation",
  props: Schema.Struct({
    /** The language spoken, such as `de-DE`; `en` by default. */
    lang: Schema.optional(Schema.String),
    /** Whether it goes on listening after a pause; `true` by default. */
    isContinuous: Schema.optional(Schema.Boolean),
    /** Whether words are told before they are final; `true` by default. */
    hasInterimResults: Schema.optional(Schema.Boolean),
    /** Whether it plays a sound when it starts and ends; `false` by default. */
    hasSounds: Schema.optional(Schema.Boolean),
  }),
  model: Schema.Struct({
    /** `undefined` until the browser has said. */
    isSupported: Schema.UndefinedOr(Schema.Boolean),
    isStartWaiting: Schema.Boolean,
    /** Names the running session, in every utterance too. */
    session: Schema.NullOr(Schema.String),
    phase: Schema.Literals(["starting", "listening", "stopping"]),
  }),
  message: ChatDictationMessage,
  events: ChatDictationEvents,
  restore: false,
}).make({
  init: () => ({
    isSupported: undefined,
    isStartWaiting: false,
    session: null,
    phase: "starting",
  }),
  update: ($, message) => {
    const { session, phase, isSupported, isStartWaiting } = $.model;
    const start = () =>
      ({ session: crypto.randomUUID(), phase: "starting" }) as const;
    const end = (words: ChatWords) => {
      const ended = $.evolve({ session: null })
        .emit(ChatDictationEvents.Dictated({ words }))
        .emit(ChatDictationEvents.Ended());
      return $.props.hasSounds === true && phase !== "starting"
        ? ended.run(PlaySound.make({ sound: "stop" }))
        : ended;
    };
    const act = (action: Action) => {
      if (isSupported === undefined)
        return $.evolve({ isStartWaiting: action === "start" });
      if (action === "start")
        return session === null && isSupported ? $.evolve(start()) : $.model;
      if (session === null) return $.model;
      if (action === "cancel" || phase === "starting")
        return end(ChatWords.Cancelled());
      if (phase === "stopping") return $.model;
      return $.evolve({ phase: "stopping" }).run(Stop.make({ session }));
    };
    switch (message._tag) {
      case "FoundSupport": {
        return $.evolve({
          isSupported: message.isSupported,
          isStartWaiting: false,
          ...(message.isSupported && isStartWaiting ? start() : {}),
        });
      }
      case "Pressed": {
        if (session === null) return act("start");
        return act("stop");
      }
      case "Controlled": {
        return act(message.action);
      }
      case "Finished": {
        return message.session === session
          ? end(ChatWords.Finished())
          : $.model;
      }
      case "Reported": {
        const { event } = message;
        if (message.session !== session) return $.model;
        switch (event._tag) {
          case "Started": {
            const started = $.evolve({ phase: "listening" }).emit(
              ChatDictationEvents.Started(),
            );
            return $.props.hasSounds === true
              ? started.run(PlaySound.make({ sound: "start" }))
              : started;
          }
          case "Heard": {
            return $.emit(
              ChatDictationEvents.Dictated({
                words: ChatWords.Heard({
                  utterance: `${session} ${String(event.utterance)}`,
                  text: event.text,
                  isFinal: event.isFinal,
                }),
              }),
            );
          }
          case "ChangedSpeaking": {
            return $.emit(ChatDictationEvents.ChangedSpeaking(event));
          }
          case "Failed": {
            return $.emit(ChatDictationEvents.Failed(event));
          }
        }
      }
    }
  },
  subscriptions: ({ model: { session }, props }) => [
    Subscription.make(
      "support",
      Stream.fromEffect(
        SpeechRecognition.use(({ isSupported }) => isSupported),
      ).pipe(
        Stream.map((isSupported) =>
          ChatDictationMessage.FoundSupport({ isSupported }),
        ),
      ),
    ),
    session !== null &&
      Subscription.make("listen", session, () =>
        listen({
          session,
          lang: props.lang ?? LOCALE,
          isContinuous: props.isContinuous ?? true,
          hasInterimResults: props.hasInterimResults ?? true,
        }).pipe(
          Stream.map((event) =>
            ChatDictationMessage.Reported({ session, event }),
          ),
          Stream.concat(
            Stream.make(ChatDictationMessage.Finished({ session })),
          ),
        ),
      ),
  ],
  parts: (p, { isSupported, session, phase }) => ({
    isSupported: isSupported === true,
    /** From the press, while the browser may still ask for the microphone. */
    isOn: session !== null,
    isListening: session !== null && phase !== "starting",
    button: p.part("button", (b) =>
      b
        .ref(Button)
        .attr("type", "button")
        .disabled(isSupported !== true)
        .attr(
          "aria-disabled",
          session !== null && phase === "stopping" ? "true" : undefined,
        )
        // Keeps focus in the text box, and so a phone's keyboard up.
        .on("mousedown", () => undefined, { preventDefault: "always" })
        .on("click", ChatDictationMessage.Pressed())
        .onMount(
          TakeControl().pipe(
            Mount.map((action) => ChatDictationMessage.Controlled({ action })),
          ),
        ),
    ),
    meter: p.part("span", (b) =>
      b
        .attr("aria-hidden", "true")
        .onMount(
          ShowLevels({ session: session ?? "" }).pipe(
            Mount.map(() => Component.noop),
          ),
        ),
    ),
  }),
});
