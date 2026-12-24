import { FileInput } from "#astryx-effect/FileInput.ts";
import type { DrawField } from "#behavior/effect.ts";

export const draw: DrawField = (h, field) => {
  const names = Array.isArray(field.value) ? field.value : [];
  return h.div.children(
    h.output.attr("data-behavior-names", "").children(names.join(", ")),
    FileInput(h, {
      label: "Photos",
      placeholder: "Choose images",
      mode: field.variant === "dropzone" ? "dropzone" : "input",
      props: {
        accept: ["image/*"],
        multiple: true,
        disabled: field.isDisabled,
        invalid: field.decorations.includes("error"),
      },
      error: "This is wrong",
      fileNames: names,
      onEmit: (event) =>
        event._tag === "Picked"
          ? field.changed(event.files.map((file) => file.name))
          : undefined,
      onClear: field.changed([]),
    }),
  );
};
