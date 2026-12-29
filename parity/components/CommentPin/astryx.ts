import { CommentPin } from "@astryxdesign/core/CommentPin";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  CommentPin: ({ props }) => createElement(loose(CommentPin), props),
};
