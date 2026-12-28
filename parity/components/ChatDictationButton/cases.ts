import type { Case, Node } from "#parity/cases.ts";
import { W } from "#parity/shared/cases.ts";

interface DictationButtonProps {
  readonly size?: "sm" | "md" | undefined;
  readonly isListening?: boolean | undefined;
  readonly volume?: number | undefined;
  readonly bands?: readonly number[] | undefined;
}

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly ChatDictationButton: {
      readonly props: DictationButtonProps;
      readonly children: readonly [];
    };
  }
}

const button = (props: DictationButtonProps): Node => ({
  component: "ChatDictationButton",
  props,
  children: [],
});

const VOICE = {
  isListening: true,
  volume: 0.1,
  bands: [0.02, 0.09, 0.3, 0.05, 0],
};

export const cases: readonly Case[] = [
  { id: "chat-dictation-button", width: W, node: button({}) },
  { id: "chat-dictation-button-sm", width: W, node: button({ size: "sm" }) },
  { id: "chat-dictation-button-listening", width: W, node: button(VOICE) },
  {
    id: "chat-dictation-button-listening-sm",
    width: W,
    node: button({ ...VOICE, size: "sm" }),
  },
  {
    id: "chat-dictation-button-loud",
    width: W,
    node: button({ ...VOICE, volume: 0.25 }),
  },
];
