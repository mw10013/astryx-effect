import {
  borderVars,
  colorVars,
  spacingVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { Button } from "astryx-effect/Button.ts";
import { DropdownMenu } from "astryx-effect/DropdownMenu.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { LayerProvider } from "astryx-effect/LayerProvider.ts";
import { Switch } from "astryx-effect/Switch.ts";
import { Text } from "astryx-effect/Text.ts";
import {
  showToast,
  ToastProvider,
  ToastViewport,
} from "astryx-effect/Toast.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const BAR_HEIGHT = "4.5rem";

const styles = stylex.create({
  bar: {
    position: "fixed",
    insetInline: 0,
    bottom: 0,
    zIndex: 10,
    display: "flex",
    alignItems: "center",
    boxSizing: "border-box",
    height: BAR_HEIGHT,
    paddingInline: spacingVars["--spacing-4"],
    borderTopWidth: borderVars["--border-width"],
    borderTopStyle: "solid",
    borderTopColor: colorVars["--color-border"],
    backgroundColor: colorVars["--color-background-surface"],
  },
});

const SaveMessage = UiSchema.TaggedEnum({ PressedSave: {} });

const SaveEpisode = Html.component({
  name: "SaveEpisode",
  model: Schema.Null,
  message: SaveMessage,
}).make({
  init: () => null,
  update: ($) =>
    $.send(
      ToastProvider,
      showToast({ body: "Episode saved", uniqueID: "episode" }),
    ),
  view: (h) =>
    Button(h, { label: "Save episode", onPress: SaveMessage.PressedSave() }),
});

const ACTIONS = [
  { value: "queue", label: "Add to queue" },
  { value: "download", label: "Download" },
  { value: "share", label: "Copy link" },
  { value: "played", label: "Mark as played" },
];

const PlayerMessage = UiSchema.TaggedEnum({
  Toggled: { checked: Schema.Boolean },
  RequestedOpen: {},
  RequestedClose: {},
});

export const LayerProviderPlayer = Html.component({
  name: "LayerProviderPlayer",
  model: Schema.Struct({ isPlaying: Schema.Boolean, open: Schema.Boolean }),
  message: PlayerMessage,
}).make({
  init: () => ({ isPlaying: false, open: false }),
  update: {
    Toggled: ($, { checked }) => $.evolve({ isPlaying: checked }),
    RequestedOpen: ($) => $.evolve({ open: true }),
    RequestedClose: ($) => $.evolve({ open: false }),
  },
  view: (h, { isPlaying, open }) =>
    LayerProvider(h, {
      inset: isPlaying ? { blockEnd: BAR_HEIGHT } : {},
      view: (inner) =>
        ToastViewport(inner, {
          view: () =>
            VStack(inner, { gap: 4, hAlign: "start" }).children(
              Switch(inner, {
                label: "Show the player",
                props: { checked: isPlaying },
                onToggle: ({ checked }) => PlayerMessage.Toggled({ checked }),
              }),
              HStack(inner, { gap: 2, wrap: "wrap" }).children(
                DropdownMenu(inner, {
                  button: { label: "Episode" },
                  props: { open, items: ACTIONS },
                  items: ACTIONS.map(({ value }) => ({ value })),
                  onEmit: {
                    RequestedOpen: () => PlayerMessage.RequestedOpen(),
                    RequestedClose: () => PlayerMessage.RequestedClose(),
                    Picked: () => undefined,
                    Highlighted: () => undefined,
                    RequestedQuery: () => undefined,
                    Settled: () => undefined,
                  },
                }),
                SaveEpisode(inner, {}),
              ),
              isPlaying &&
                inner.section
                  .attr("aria-label", "Player")
                  .class(stylex.props(styles.bar).className)
                  .children(
                    VStack(inner, {}).children(
                      Text(inner, { type: "label" }).children(
                        "The Analytical Engine, part 2",
                      ),
                      Text(inner, { type: "supporting" }).children(
                        "12 minutes left",
                      ),
                    ),
                  ),
            ),
        }),
    }),
});
