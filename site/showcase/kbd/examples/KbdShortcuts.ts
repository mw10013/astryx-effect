import { HStack } from "astryx-effect/HStack.ts";
import { Kbd } from "astryx-effect/Kbd.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

const SHORTCUTS = [
  { keys: "mod+k", action: "Search" },
  { keys: "mod+shift+p", action: "Command palette" },
  { keys: "shift+enter", action: "New line" },
  { keys: "alt+up", action: "Move line up" },
  { keys: "esc", action: "Close" },
];

export const KbdShortcuts = Html.component({
  name: "KbdShortcuts",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    VStack(h, { gap: 2, width: 280 }).children(
      ...SHORTCUTS.map(({ keys, action }) =>
        HStack(h, { gap: 3, vAlign: "center", hAlign: "between" }).children(
          Text(h).children(action),
          Kbd(h, { key: keys, keys }),
        ),
      ),
    ),
});
