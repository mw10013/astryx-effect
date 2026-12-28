import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Fieldset",
  description:
    "Several fields under one legend, which names them as a group and can disable them all.",
  examples: [
    {
      id: "form",
      title: "In a form",
      description:
        "Effect UI's own Form around a Fieldset, whose FormLayout puts two fields side by side. Submit it empty and the first field with an error takes focus.",
      file: "FieldsetForm",
    },
    {
      id: "disabled",
      title: "Disabled together",
      description:
        "props.disabled disables every field inside, with nothing passed to them.",
      file: "FieldsetDisabled",
    },
  ],
};
