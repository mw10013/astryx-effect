import { Slider } from "#astryx-effect/Slider.ts";
import type { DrawField } from "#behavior/effect.ts";

export const draw: DrawField = (h, field) => {
  const [low = "0", high = "0"] =
    typeof field.value === "string" ? [] : (field.value ?? []);
  return Slider(h, {
    label: "Price",
    width: 320,
    htmlName: field.name,
    props: {
      value: [Number(low), Number(high)],
      max: 10,
      disabled: field.isDisabled,
      invalid: field.decorations.includes("error"),
    },
    error: "This is wrong",
    onEmit: {
      Moved: ({ value }) =>
        typeof value === "number"
          ? undefined
          : field.changed(value.map(String)),
      Committed: () => undefined,
    },
  });
};
