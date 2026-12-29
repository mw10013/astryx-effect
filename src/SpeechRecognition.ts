/**
 * Speech to text, and how loud the microphone is: Astryx 0.7.35's
 * `Chat/useSpeechRecognition.ts` and the sounds of `Chat/useChatDictation.ts`,
 * as a service. `ChatDictation` uses it; an app can provide its own, such as
 * one that sends the sound to a transcription API.
 *
 * The default is the browser's, which Chrome and Safari have. Chrome sends the
 * sound to a server.
 */

import type * as Cause from "effect/Cause";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Queue from "effect/Queue";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as UiSchema from "effect/ui/UiSchema";

import {
  measureSound,
  SILENCE,
  type SoundLevels,
  type SoundMeter,
} from "./soundLevels.ts";
import { readResults } from "./speechResults.ts";

export type { SoundLevels } from "./soundLevels.ts";

export const SpeechEvent = UiSchema.TaggedEnum({
  Started: {},
  /** `text` replaces the last one of the same `utterance`, until `isFinal`. */
  Heard: {
    utterance: Schema.Number,
    text: Schema.String,
    isFinal: Schema.Boolean,
  },
  ChangedSpeaking: { isSpeaking: Schema.Boolean },
  /** `error` is a `SpeechRecognitionErrorEvent`'s, such as `not-allowed`. */
  Failed: { error: Schema.String, message: Schema.String },
});
export type SpeechEvent = typeof SpeechEvent.Type;

export interface SpeechOptions {
  readonly session: string;
  readonly lang: string;
  /** Whether it goes on listening after a pause. */
  readonly isContinuous: boolean;
  /** Whether it reports words it may still change. */
  readonly hasInterimResults: boolean;
}

export interface SpeechRecognition {
  readonly isSupported: Effect.Effect<boolean>;
  /** Starting a new browser session ends the previous stream with its last words. */
  readonly listen: (options: SpeechOptions) => Stream.Stream<SpeechEvent>;
  /** Ends `listen` once it has reported the words heard so far. */
  readonly stop: (session: string) => Effect.Effect<void>;
  readonly levels: (session: string) => Effect.Effect<SoundLevels>;
  readonly playSound: (sound: "start" | "stop") => Effect.Effect<void>;
}

interface RecognizerEvents {
  readonly start: Event;
  readonly speechstart: Event;
  readonly speechend: Event;
  readonly result: SpeechRecognitionEvent;
  readonly nomatch: Event;
  readonly error: SpeechRecognitionErrorEvent;
  readonly end: Event;
}

// TypeScript's DOM types lack the recognizer itself.
interface Recognizer extends EventTarget {
  addEventListener: <K extends keyof RecognizerEvents>(
    type: K,
    run: (event: RecognizerEvents[K]) => void,
    options: AddEventListenerOptions,
  ) => void;
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  readonly start: () => void;
  readonly stop: () => void;
  readonly abort: () => void;
}

interface SpeechWindow {
  readonly SpeechRecognition?: new () => Recognizer;
  readonly webkitSpeechRecognition?: new () => Recognizer;
}

const recognizerClass = () => {
  const { SpeechRecognition: standard, webkitSpeechRecognition: prefixed } =
    globalThis as SpeechWindow;
  return standard ?? prefixed;
};

/** Chrome leaves `message` empty. */
const MESSAGES: Readonly<Record<string, string>> = {
  "no-speech": "No speech was detected.",
  "not-allowed": "This page may not use the microphone.",
  "service-not-allowed": "This browser does not allow speech recognition.",
  "audio-capture": "No microphone was found.",
  network: "Speech recognition could not reach its server.",
  "language-not-supported": "Speech recognition does not know this language.",
};

const failed = (error: string, message = "") =>
  SpeechEvent.Failed({
    error,
    message:
      message === ""
        ? (MESSAGES[error] ?? "Speech recognition failed.")
        : message,
  });

/** Astryx's plop. */
const playPlop = (audio: AudioContext, frequency: number, delay: number) => {
  const at = audio.currentTime + delay;
  const length = 0.06;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.frequency.setValueAtTime(frequency * 1.3, at);
  oscillator.frequency.exponentialRampToValueAtTime(frequency, at + 0.01);
  oscillator.frequency.exponentialRampToValueAtTime(
    frequency * 0.93,
    at + length,
  );
  gain.gain.setValueAtTime(0.25, at);
  gain.gain.exponentialRampToValueAtTime(0.05, at + length * 0.12);
  gain.gain.exponentialRampToValueAtTime(0.001, at + length);
  oscillator.connect(gain);
  gain.connect(audio.destination);
  oscillator.start(at);
  oscillator.stop(at + length);
  return oscillator;
};

const makeBrowser = (): SpeechRecognition => {
  let running:
    | {
        readonly session: string;
        readonly recognizer: Recognizer;
        readonly close: () => void;
        meter?: SoundMeter;
      }
    | undefined;

  const start = (
    options: SpeechOptions,
    queue: Queue.Queue<SpeechEvent, Cause.Done>,
  ) => {
    const controller = new AbortController();
    const { signal } = controller;
    const Recognizer = recognizerClass();
    if (Recognizer === undefined) {
      Queue.offerUnsafe(queue, failed("service-not-allowed"));
      Queue.endUnsafe(queue);
      return () => undefined;
    }
    const recognizer = new Recognizer();
    recognizer.lang = options.lang;
    recognizer.continuous = options.isContinuous;
    recognizer.interimResults = options.hasInterimResults;
    let settled = 0;
    let hadInterim = false;
    let audio: AudioContext | undefined;
    const close = () => {
      if (signal.aborted) return;
      controller.abort();
      recognizer.abort();
      void audio?.close();
      running = undefined;
      Queue.endUnsafe(queue);
    };
    const send = (event: SpeechEvent) => {
      Queue.offerUnsafe(queue, event);
    };
    const on = <K extends keyof RecognizerEvents>(
      type: K,
      run: (event: RecognizerEvents[K]) => void,
    ) => {
      recognizer.addEventListener(type, run, { signal });
    };
    on("start", () => {
      send(SpeechEvent.Started());
      // Without levels the words still come, so a failure here is not told.
      const openAudio = () => {
        audio = new AudioContext();
        return audio;
      };
      void measureSound(openAudio, signal).then(
        (measured) => {
          if (running?.recognizer === recognizer) running.meter = measured;
        },
        () => undefined,
      );
    });
    on("speechstart", () => {
      send(SpeechEvent.ChangedSpeaking({ isSpeaking: true }));
    });
    on("speechend", () => {
      send(SpeechEvent.ChangedSpeaking({ isSpeaking: false }));
    });
    on("result", ({ results }) => {
      const read = readResults([...results], settled, hadInterim);
      hadInterim = results.length > read.settled;
      ({ settled } = read);
      for (const heard of read.heard) send(SpeechEvent.Heard(heard));
    });
    on("nomatch", () => {
      send(failed("no-speech"));
    });
    on("error", ({ error, message }) => {
      send(failed(error, message));
    });
    on("end", () => {
      Queue.endUnsafe(queue);
    });
    running?.close();
    running = { session: options.session, recognizer, close };
    recognizer.start();
    return close;
  };

  return {
    isSupported: Effect.sync(() => recognizerClass() !== undefined),
    listen: (options) =>
      Stream.callback<SpeechEvent>((queue) =>
        Effect.acquireRelease(
          Effect.sync(() => start(options, queue)),
          (close) => Effect.sync(close),
        ),
      ),
    stop: (session) =>
      Effect.sync(() => {
        if (running?.session === session) running.recognizer.stop();
      }),
    levels: (session) =>
      Effect.sync(() =>
        running?.session === session ? (running.meter?.() ?? SILENCE) : SILENCE,
      ),
    playSound: (sound) =>
      Effect.sync(() => {
        // Astryx plays none on iOS.
        if (/iPad|iPhone|iPod/u.test(navigator.userAgent)) return;
        const audio = new AudioContext();
        const [first, second] = sound === "start" ? [392, 523] : [523, 392];
        playPlop(audio, first, 0);
        playPlop(audio, second, 0.07).addEventListener("ended", () => {
          void audio.close();
        });
      }),
  };
};

export const SpeechRecognition = Context.Reference<SpeechRecognition>(
  "astryx-effect/SpeechRecognition",
  { defaultValue: makeBrowser },
);
