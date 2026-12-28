import { drawDictationButton } from "#astryx-effect/ChatDictationButton.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  ChatDictationButton: (h, { props }) => {
    const { size, isListening = false, volume = 0, bands = [] } = props;
    return h.span
      .style({
        display: "inline-flex",
        "--_dictation-volume": String(volume),
        ...Object.fromEntries(
          bands.map((band, index) => [
            `--_dictation-band-${String(index)}`,
            String(band),
          ]),
        ),
      })
      .children(
        drawDictationButton(
          h,
          {
            isSupported: true,
            isOn: isListening,
            isListening,
            button: (element) => element,
            meter: (element) => element,
          },
          { size },
        ),
      );
  },
};
