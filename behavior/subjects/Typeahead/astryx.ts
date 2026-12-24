import { createStaticSource, Typeahead } from "@astryxdesign/core/Typeahead";
import { createElement, Fragment } from "react";

import type { DrawField } from "#behavior/astryx.ts";

import { CITIES } from "./subject.ts";

const ITEMS = CITIES.map(({ value, label }) => ({ id: value, label }));
const SOURCE = createStaticSource(ITEMS);

// Astryx's posts nothing, so an app that posts the value draws its own input.
export const draw: DrawField = (field) =>
  createElement(
    Fragment,
    null,
    createElement(Typeahead, {
      label: "City",
      hasClear: !field.decorations.includes("no-clear"),
      ...(field.decorations.includes("icon") && {
        startIcon: "search" as const,
      }),
      hasEntriesOnFocus: field.variant === "entries-on-focus",
      searchSource: SOURCE,
      debounceMs: 0,
      value: ITEMS.find(({ id }) => id === field.value) ?? null,
      isDisabled: field.isDisabled,
      ...(field.decorations.includes("description") && {
        description: "Choose with care",
      }),
      isRequired: field.decorations.includes("required"),
      ...(field.decorations.includes("error") && {
        status: { type: "error", message: "This is wrong" } as const,
      }),
      onChange: (item) => {
        field.changed(item?.id ?? null);
      },
    }),
    createElement("input", {
      type: "hidden",
      name: "field",
      value: typeof field.value === "string" ? field.value : "",
      disabled: field.isDisabled,
    }),
  );
