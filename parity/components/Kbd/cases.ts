import type { KbdLookProps } from "#astryx-effect/Kbd.ts";
import type { Case, Node } from "#parity/cases.ts";
import { hstack, text, W } from "#parity/shared/cases.ts";

type KbdProps = Omit<KbdLookProps, "xstyle">;

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Kbd: {
      readonly props: KbdProps;
      readonly children: readonly [];
    };
  }
}

const kbd = (keys: string): Node => ({
  component: "Kbd",
  props: { keys },
  children: [],
});

const SHORTCUTS = [
  ["k", "k"],
  ["mod-k", "mod+k"],
  ["shift-enter", "shift+enter"],
  ["ctrl-alt-backspace", "ctrl+alt+backspace"],
  ["mod-shift-p", "mod+shift+p"],
  ["meta-tab", "meta+tab"],
  ["esc", "esc"],
  ["arrows", "up+down+left+right"],
  ["plus", "mod+plus"],
  ["return", "Return"],
] as const;

export const cases: readonly Case[] = [
  ...SHORTCUTS.map(([id, keys]) => ({
    id: `kbd-${id}`,
    width: W,
    node: kbd(keys),
  })),
  {
    id: "kbd-in-text",
    width: W,
    node: hstack({ gap: 2, vAlign: "center" }, text("Search"), kbd("mod+k")),
  },
];
