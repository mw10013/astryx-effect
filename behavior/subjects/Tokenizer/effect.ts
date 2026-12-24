import { Tokenizer } from "#astryx-effect/Tokenizer.ts";
import type { DrawField } from "#behavior/effect.ts";

import { TAGS } from "./subject.ts";

export const draw: DrawField = (h, field) => {
  const items = [
    ...TAGS,
    ...field.created.map((text) => ({ value: text, label: text })),
  ];
  const picked = Array.isArray(field.value)
    ? (field.value as readonly string[])
    : [];
  return Tokenizer(h, {
    label: "Tags",
    placeholder: "Add tags",
    hasClear: true,
    hasCreate: field.variant === "create",
    hasEntriesOnFocus: field.variant === "entries-on-focus",
    error: "This is wrong",
    props: {
      items,
      value: picked.map(
        (value) =>
          items.find((item) => item.value === value) ?? { value, label: value },
      ),
      name: field.name,
      invalid: field.decorations.includes("error"),
      disabled: field.isDisabled,
    },
    onEmit: {
      Picked: ({ value }) => field.changed(value.map((item) => item.value)),
      Created: ({ value, query }) =>
        field.changed(
          value.map((item) => item.value),
          query,
        ),
      Queried: () => undefined,
    },
  });
};
