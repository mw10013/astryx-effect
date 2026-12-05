import { svg } from "astryx-effect/glyph.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { IconButton } from "astryx-effect/IconButton.ts";
import { Text } from "astryx-effect/Text.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import { Heart as HeartSvg } from "lucide-static";

const Heart = svg(HeartSvg);

const IconButtonPressMessage = UiSchema.TaggedEnum({ Pressed: {} });

export const IconButtonPress = Html.component({
  name: "IconButtonPress",
  model: Schema.Struct({ isLiked: Schema.Boolean }),
  message: IconButtonPressMessage,
}).make({
  init: () => ({ isLiked: false }),
  update: ($) => $.evolve({ isLiked: (isLiked) => !isLiked }),
  view: (h, model) =>
    HStack(h, { gap: 3, vAlign: "center" }).children(
      IconButton(h, {
        label: model.isLiked ? "Unlike" : "Like",
        icon: Icon(h, { icon: Heart }),
        variant: model.isLiked ? "primary" : "secondary",
        onPress: IconButtonPressMessage.Pressed(),
      }),
      Text(h, { type: "supporting" }).children(
        model.isLiked ? "Liked" : "Not liked yet",
      ),
    ),
});
