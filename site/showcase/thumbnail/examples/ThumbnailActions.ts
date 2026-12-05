import { HStack } from "astryx-effect/HStack.ts";
import { Switch } from "astryx-effect/Switch.ts";
import { Text } from "astryx-effect/Text.ts";
import { Thumbnail } from "astryx-effect/Thumbnail.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

import { DESERT, DUSK, MEADOW } from "./pictures.ts";

const FILES = [
  { name: "dusk.png", alt: "A dark hill at dusk", src: DUSK },
  { name: "meadow.png", alt: "A green hill", src: MEADOW },
  { name: "desert.png", alt: "A red dune", src: DESERT },
];

const ThumbnailActionsMessage = UiSchema.TaggedEnum({
  PressedThumbnail: { name: Schema.String },
  RemovedThumbnail: { name: Schema.String },
  ToggledDisabled: { isDisabled: Schema.Boolean },
});

export const ThumbnailActions = Html.component({
  name: "ThumbnailActions",
  model: Schema.Struct({
    names: Schema.Array(Schema.String),
    opened: Schema.NullOr(Schema.String),
    isDisabled: Schema.Boolean,
  }),
  message: ThumbnailActionsMessage,
}).make({
  init: () => ({
    names: FILES.map((file) => file.name),
    opened: null,
    isDisabled: false,
  }),
  update: {
    PressedThumbnail: ($, { name }) => $.evolve({ opened: () => name }),
    RemovedThumbnail: ($, { name }) =>
      $.evolve({ names: (names) => names.filter((kept) => kept !== name) }),
    ToggledDisabled: ($, { isDisabled }) =>
      $.evolve({ isDisabled: () => isDisabled }),
  },
  view: (h, model) =>
    VStack(h, { gap: 4 }).children(
      HStack(h, { gap: 3 }).children(
        FILES.filter((file) => model.names.includes(file.name)).map((file) =>
          Thumbnail(h, {
            key: file.name,
            src: file.src,
            alt: file.alt,
            label: file.name,
            isDisabled: model.isDisabled,
            onPress: ThumbnailActionsMessage.PressedThumbnail({
              name: file.name,
            }),
            onRemove: ThumbnailActionsMessage.RemovedThumbnail({
              name: file.name,
            }),
          }),
        ),
      ),
      Text(h, { type: "supporting", color: "secondary" })
        .attr("role", "status")
        .children(
          model.opened === null ? "Nothing opened" : `Opened ${model.opened}`,
        ),
      Switch(h, {
        label: "Disabled",
        props: { checked: model.isDisabled },
        onToggle: ({ checked }) =>
          ThumbnailActionsMessage.ToggledDisabled({ isDisabled: checked }),
      }),
    ),
});
