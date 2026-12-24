import * as DateTime from "effect/DateTime";

import { DateInput } from "#astryx-effect/DateInput.ts";
import type { DrawField } from "#behavior/effect.ts";

import { MAX, MIN, TODAY } from "./subject.ts";

const at = (date: string) => DateTime.makeUnsafe(`${date}T00:00:00Z`);

export const draw: DrawField = (h, field) =>
  DateInput(h, {
    label: "Start date",
    hasClear: true,
    error: "This is wrong",
    isLoading: field.decorations.includes("loading"),
    props: {
      value: typeof field.value === "string" ? at(field.value) : null,
      today: at(TODAY),
      min: at(MIN),
      max: at(MAX),
      name: field.name,
      invalid: field.decorations.includes("error"),
      readOnly: field.isReadOnly,
      disabled: field.isDisabled,
    },
    onEmit: {
      Picked: ({ date }) =>
        field.changed(date === null ? null : DateTime.formatIsoDateUtc(date)),
    },
  });
