import { TimeInput, type TimeInputProps } from "@astryxdesign/core/TimeInput";
import { createElement, Fragment } from "react";

import type { DrawField } from "#behavior/astryx.ts";

import { MAX, MIN } from "./subject.ts";

type Time = NonNullable<TimeInputProps["value"]>;

// Astryx's named input posts its text, so an app that posts the time draws its
// own input beside it.
export const draw: DrawField = (field) =>
  createElement(
    Fragment,
    null,
    createElement(TimeInput, {
      label: "Start time",
      presentation: "text-input",
      hasClear: !field.decorations.includes("no-clear"),
      min: MIN as Time,
      max: MAX as Time,
      value:
        typeof field.value === "string" ? (field.value as Time) : undefined,
      isDisabled: field.isDisabled,
      ...(field.decorations.includes("description") && {
        description: "Choose with care",
      }),
      isRequired: field.decorations.includes("required"),
      ...(field.decorations.includes("error") && {
        status: { type: "error", message: "This is wrong" } as const,
      }),
      isLoading: field.decorations.includes("loading"),
      onChange: (time) => {
        field.changed(time ?? null);
      },
    }),
    createElement("input", {
      type: "hidden",
      name: "field",
      value: typeof field.value === "string" ? field.value : "",
      disabled: field.isDisabled,
    }),
  );
