/**
 * How loud a microphone is. The noise floor, the bands and their numbers are
 * those of Astryx 0.7.35 `Chat/useSpeechRecognition.ts`.
 */

export interface SoundLevels {
  /** From `0` to `1`, over what the room sounded like at first. */
  readonly volume: number;
  /** Five bands of a voice from low to high, each from `0` to `1`. */
  readonly bands: readonly number[];
}

export const SILENCE: SoundLevels = { volume: 0, bands: [0, 0, 0, 0, 0] };

/**
 * Reads the levels now. The first `NOISE_READS` reads measure the room and
 * return `SILENCE`.
 */
export type SoundMeter = () => SoundLevels;

const NOISE_READS = 60;
/** Several readers in one frame share a read, or the room is measured too fast. */
const READ_INTERVAL_MS = 12;
/** Where each band ends, in the analyser's bins; the last ends with them. */
const BAND_ENDS = [3, 6, 11, 18, 128];

const mean = (values: readonly number[]) =>
  values.reduce((sum, value) => sum + value, 0) / values.length;

export const LOUDNESS_READS = 30;

/** Whether the last volumes are a voice raised for a while, as Astryx's. */
export const isLoud = (volumes: readonly number[]) =>
  volumes.length >= 10 && mean(volumes) >= 0.15;

/** `read` gives the loudness of each of 128 bins, from `0` to `255`. */
export const soundMeter = (read: () => ArrayLike<number>): SoundMeter => {
  let reads = 0;
  let floor: readonly number[] = [];
  return () => {
    const bins = Array.from(read(), (value) => value / 255);
    if (reads < NOISE_READS) {
      reads += 1;
      floor = bins.map((value, bin) => Math.max(value, floor[bin] ?? 0));
      return SILENCE;
    }
    const clean = bins.map((value, bin) =>
      Math.max(0, value - (floor[bin] ?? 0) * 1.1),
    );
    return {
      volume: mean(clean),
      bands: BAND_ENDS.map((end, band) =>
        mean(clean.slice(BAND_ENDS[band - 1] ?? 1, end)),
      ),
    };
  };
};

/** Opens the microphone until `signal` aborts. */
export const measureSound = async (
  audioContext: () => AudioContext,
  signal: AbortSignal,
): Promise<SoundMeter> => {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const close = () => {
    for (const track of stream.getTracks()) track.stop();
  };
  // Permission can be granted after dictation ended.
  if (signal.aborted) {
    close();
    return () => SILENCE;
  }
  signal.addEventListener("abort", close, { once: true });
  const audio = audioContext();
  const source = audio.createMediaStreamSource(stream);
  const analyser = audio.createAnalyser();
  analyser.fftSize = 256;
  analyser.smoothingTimeConstant = 0.5;
  source.connect(analyser);
  signal.addEventListener(
    "abort",
    () => {
      source.disconnect();
    },
    { once: true },
  );
  const bins = new Uint8Array(analyser.frequencyBinCount);
  const meter = soundMeter(() => {
    analyser.getByteFrequencyData(bins);
    return bins;
  });
  let levels = SILENCE;
  let readAt = -Infinity;
  return () => {
    const now = performance.now();
    if (now - readAt < READ_INTERVAL_MS) return levels;
    readAt = now;
    levels = meter();
    return levels;
  };
};
