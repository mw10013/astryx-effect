import { Slider } from "#astryx-effect/Slider.ts";
import type { DrawField } from "#behavior/effect.ts";

export const draw: DrawField = (h, field) =>
  Slider(h, {
    label: "Volume",
    width: 320,
    htmlName: field.name,
    props: {
      value: Number(field.value),
      max: 10,
      disabled: field.isDisabled,
      invalid: field.decorations.includes("error"),
    },
    error: "This is wrong",
    onEmit: {
      Moved: ({ value }) => field.changed(String(value)),
      Committed: () => undefined,
    },
  });
