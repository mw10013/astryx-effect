import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "FileInput",
  description:
    "A labelled file picker: a row like a text field, or a drop zone for dragged files.",
  examples: [
    {
      id: "resume",
      title: "Input",
      description:
        "One PDF at most 5 MB; a file the kit rejects marks the field invalid with its message.",
      file: "FileInputResume",
    },
    {
      id: "dropzone",
      title: "Drop zone",
      description:
        "maxFiles applies to each drop or pick. The first three accepted photos replace the previous selection. Additional photos trigger a rejection.",
      file: "FileInputDropzone",
    },
  ],
};
