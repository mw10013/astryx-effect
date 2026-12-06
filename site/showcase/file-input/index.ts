import type { Showcase } from "#site/showcase.ts";

import { FileInputDropzone } from "./examples/FileInputDropzone.ts";
import fileInputDropzoneCode from "./examples/FileInputDropzone.ts?raw";
import { FileInputResume } from "./examples/FileInputResume.ts";
import fileInputResumeCode from "./examples/FileInputResume.ts?raw";

export const showcase: Showcase = {
  slug: "file-input",
  name: "FileInput",
  description:
    "A labelled file picker: a row like a text field, or a drop zone for dragged files.",
  examples: [
    {
      id: "resume",
      title: "Input",
      description:
        "One PDF at most 5 MB; a file the kit rejects marks the field invalid with its message.",
      code: fileInputResumeCode,
      render: (h) => FileInputResume(h, {}),
    },
    {
      id: "dropzone",
      title: "Drop zone",
      description:
        "Several images, dropped or picked, listed by name, with a button that clears them.",
      code: fileInputDropzoneCode,
      render: (h) => FileInputDropzone(h, {}),
    },
  ],
};
