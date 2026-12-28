import { Button } from "astryx-effect/Button.ts";
import {
  CommandPalette,
  type CommandPaletteItem,
} from "astryx-effect/CommandPalette.ts";
import { svg } from "astryx-effect/glyph.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Text } from "astryx-effect/Text.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import {
  FilePlus as FilePlusSvg,
  Save as SaveSvg,
  Settings as SettingsSvg,
  User as UserSvg,
} from "lucide-static";

const COMMANDS: readonly CommandPaletteItem[] = [
  {
    value: "settings",
    label: "Open settings",
    group: "Navigation",
    icon: svg(SettingsSvg),
    shortcut: "mod+,",
  },
  {
    value: "profile",
    label: "View profile",
    group: "Navigation",
    icon: svg(UserSvg),
  },
  {
    value: "new-file",
    label: "Create new file",
    group: "Actions",
    icon: svg(FilePlusSvg),
    shortcut: "mod+n",
  },
  {
    value: "save",
    label: "Save",
    group: "Actions",
    icon: svg(SaveSvg),
    shortcut: "mod+s",
    disabled: true,
  },
];

const CommandPaletteGroupsMessage = UiSchema.TaggedEnum({
  OpenedPalette: {},
  ClosedPalette: {},
  PickedCommand: { value: Schema.String },
});

export const CommandPaletteGroups = Html.component({
  name: "CommandPaletteGroups",
  model: Schema.Struct({ open: Schema.Boolean, last: Schema.String }),
  message: CommandPaletteGroupsMessage,
}).make({
  init: () => ({ open: false, last: "" }),
  update: {
    OpenedPalette: ($) => $.evolve({ open: true }),
    ClosedPalette: ($) => $.evolve({ open: false }),
    PickedCommand: ($, { value }) => $.evolve({ open: false, last: value }),
  },
  view: (h, model) => {
    const last = COMMANDS.find(({ value }) => value === model.last);
    return HStack(h, { gap: 3, vAlign: "center", wrap: "wrap" }).children(
      Button(h, {
        label: "Open grouped palette",
        onPress: CommandPaletteGroupsMessage.OpenedPalette(),
      }),
      last !== undefined &&
        Text(h, { type: "supporting" }).children(`Ran ${last.label}`),
      CommandPalette(h, {
        props: { open: model.open },
        label: "Commands",
        placeholder: "Search commands…",
        items: COMMANDS,
        onEmit: {
          RequestedClose: () => CommandPaletteGroupsMessage.ClosedPalette(),
          Picked: ({ value }) =>
            CommandPaletteGroupsMessage.PickedCommand({ value }),
        },
      }),
    );
  },
});
