import { Button } from "astryx-effect/Button.ts";
import { CommandPalette } from "astryx-effect/CommandPalette.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Kbd } from "astryx-effect/Kbd.ts";
import { Text } from "astryx-effect/Text.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as HtmlSubscription from "effect/ui/html/HtmlSubscription";
import * as UiSchema from "effect/ui/UiSchema";

const COMMANDS = [
  { value: "new-file", label: "New File" },
  { value: "open-file", label: "Open File…" },
  { value: "save-all", label: "Save All" },
  { value: "find-in-files", label: "Find in Files" },
  { value: "toggle-terminal", label: "Toggle Terminal" },
];

const CommandPaletteShortcutMessage = UiSchema.TaggedEnum({
  OpenedPalette: {},
  ClosedPalette: {},
  PickedCommand: { value: Schema.String },
});

export const CommandPaletteShortcut = Html.component({
  name: "CommandPaletteShortcut",
  model: Schema.Struct({ open: Schema.Boolean, last: Schema.String }),
  message: CommandPaletteShortcutMessage,
}).make({
  init: () => ({ open: false, last: "" }),
  update: {
    OpenedPalette: ($) => $.evolve({ open: true }),
    ClosedPalette: ($) => $.evolve({ open: false }),
    PickedCommand: ($, { value }) => $.evolve({ open: false, last: value }),
  },
  subscriptions: () => [
    HtmlSubscription.shortcuts([
      {
        key: "k",
        mod: true,
        whileTyping: true,
        message: CommandPaletteShortcutMessage.OpenedPalette(),
      },
    ]),
  ],
  view: (h, model) => {
    const last = COMMANDS.find(({ value }) => value === model.last);
    return HStack(h, { gap: 3, vAlign: "center", wrap: "wrap" }).children(
      Button(h, {
        label: "Open palette",
        onPress: CommandPaletteShortcutMessage.OpenedPalette(),
      }),
      Kbd(h, { keys: "mod+k" }),
      last !== undefined &&
        Text(h, { type: "supporting" }).children(`Ran ${last.label}`),
      CommandPalette(h, {
        props: { open: model.open },
        items: COMMANDS,
        onEmit: {
          RequestedClose: () => CommandPaletteShortcutMessage.ClosedPalette(),
          Picked: ({ value }) =>
            CommandPaletteShortcutMessage.PickedCommand({ value }),
        },
      }),
    );
  },
});
