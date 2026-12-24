import * as TimeField from "effect/ui/kit/TimeField";

import { TimeInput } from "#astryx-effect/TimeInput.ts";
import type { DrawField } from "#behavior/effect.ts";

import { MAX, MIN } from "./subject.ts";

export const draw: DrawField = (h, field) =>
  TimeInput(h, {
    label: "Start time",
    hasClear: !field.decorations.includes("no-clear"),
    description: field.decorations.includes("description")
      ? "Choose with care"
      : undefined,
    isRequired: field.decorations.includes("required"),
    error: "This is wrong",
    isLoading: field.decorations.includes("loading"),
    min: TimeField.TimeOfDay.make(MIN),
    max: TimeField.TimeOfDay.make(MAX),
    props: {
      value:
        typeof field.value === "string"
          ? TimeField.TimeOfDay.make(field.value)
          : null,
      name: field.name,
      required: field.decorations.includes("required"),
      invalid: field.decorations.includes("error"),
      now: TimeField.TimeOfDay.make("12:00"),
      readOnly: field.isReadOnly,
      disabled: field.isDisabled,
    },
    onEmit: { Committed: ({ time }) => field.changed(time) },
  });
