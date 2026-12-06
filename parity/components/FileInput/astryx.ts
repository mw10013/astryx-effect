import { FileInput } from "@astryxdesign/core/FileInput";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  FileInput: ({ props: { fileNames = [], ...props } }) => {
    const files = fileNames.map((name) => new File(["%PDF"], name));
    return createElement(loose(FileInput), {
      ...props,
      value: props.isMultiple === true ? files : (files[0] ?? null),
      onChange: () => undefined,
    });
  },
};
