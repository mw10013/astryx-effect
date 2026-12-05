import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

import { Thumbnail } from "#astryx-effect/Thumbnail.ts";
import type { NodeOf } from "#parity/cases.ts";
import type { Renderers } from "#parity/effect.ts";

const ThumbnailCaseMessage = UiSchema.TaggedEnum({ Opened: {}, Removed: {} });

/** The thumbnail with messages for its actions, which change nothing. */
const ThumbnailCase = Html.component({
  name: "ThumbnailCase",
  props: Schema.Struct({ node: Schema.Unknown }),
  model: Schema.Struct({}),
  message: ThumbnailCaseMessage,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) => {
    const { isOpenable, isRemovable, ...props } = (
      h.props.node as NodeOf<"Thumbnail">
    ).props;
    return Thumbnail(h, {
      ...props,
      onPress: isOpenable === true ? ThumbnailCaseMessage.Opened() : undefined,
      onRemove:
        isRemovable === true ? ThumbnailCaseMessage.Removed() : undefined,
    });
  },
});

export const renderers: Renderers = {
  Thumbnail: (h, node) => ThumbnailCase(h, { props: { node } }),
};
