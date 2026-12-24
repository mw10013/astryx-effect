import { MultiSelector } from "#astryx-effect/MultiSelector.ts";
import type { DrawField } from "#behavior/effect.ts";

import { TAGS } from "./subject.ts";

export const draw: DrawField = (h, field) =>
  MultiSelector(h, {
    label: "Tags",
    options: [...TAGS, ...field.created],
    triggerDisplay: "badges",
    maxBadges: 9,
    hasSearch: field.variant !== "plain",
    hasCreate: field.variant === "create",
    hasClear: !field.decorations.includes("no-clear"),
    description: field.decorations.includes("description")
      ? "Choose with care"
      : undefined,
    isRequired: field.decorations.includes("required"),
    error: "This is wrong",
    startIcon: field.decorations.includes("icon") ? "search" : undefined,
    isLoading: field.decorations.includes("loading"),
    props: {
      value: Array.isArray(field.value) ? field.value : [],
      name: field.name,
      required: field.decorations.includes("required"),
      invalid: field.decorations.includes("error"),
      readOnly: field.isReadOnly,
      disabled: field.isDisabled,
    },
    onEmit: {
      Picked: ({ value }) => field.changed(value),
      Created: ({ value, query }) => field.changed(value, query),
    },
  });
