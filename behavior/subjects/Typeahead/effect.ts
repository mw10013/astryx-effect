import { neutralIcons } from "#astryx-effect/neutralIcons.ts";
import { Typeahead } from "#astryx-effect/Typeahead.ts";
import type { DrawField } from "#behavior/effect.ts";

import { CITIES } from "./subject.ts";

export const draw: DrawField = (h, field) =>
  Typeahead(h, {
    label: "City",
    hasClear: !field.decorations.includes("no-clear"),
    startIcon: field.decorations.includes("icon")
      ? neutralIcons.search
      : undefined,
    description: field.decorations.includes("description")
      ? "Choose with care"
      : undefined,
    isRequired: field.decorations.includes("required"),
    error: "This is wrong",
    hasEntriesOnFocus: field.variant === "entries-on-focus",
    props: {
      items: CITIES,
      value: typeof field.value === "string" ? field.value : null,
      name: field.name,
      required: field.decorations.includes("required"),
      invalid: field.decorations.includes("error"),
      readOnly: field.isReadOnly,
      disabled: field.isDisabled,
    },
    onEmit: {
      Picked: ({ value }) =>
        field.changed(typeof value === "string" ? value : null),
    },
  });
