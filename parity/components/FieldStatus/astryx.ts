import { FieldStatus } from "@astryxdesign/core/FieldStatus";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  FieldStatus: (node) =>
    // oxlint-disable-next-line typescript/no-deprecated -- only the `tooltip` overload is deprecated, which no case draws
    createElement(loose(FieldStatus), node.props),
};
