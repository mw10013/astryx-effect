import { describe, expect, it } from "@effect/vitest";

import {
  actionForKey,
  type ChatKeyAction,
  type ChatKeyState,
} from "./chatKeys.ts";

const state: ChatKeyState = {
  suggestions: "closed",
  submitOnEnter: "always",
  canRecallOlder: false,
  canRecallNewer: false,
  isBesideOpenableToken: false,
};

const press = (keys: string, patch: Partial<ChatKeyState> = {}) => {
  const parts = keys.split("+");
  return actionForKey(
    {
      key: parts.at(-1) ?? "",
      shift: parts.includes("Shift"),
      alt: parts.includes("Alt"),
      controlOrCommand: parts.includes("Mod") || parts.includes("Control"),
      platformModifier: parts.includes("Mod"),
      isComposing: parts.includes("Composing"),
    },
    { ...state, ...patch },
  );
};

type Row = readonly [string, Partial<ChatKeyState>, ChatKeyAction | undefined];

describe("actionForKey", () => {
  it.each<Row>([
    ["Enter", {}, "send"],
    ["Shift+Enter", {}, "newline"],
    ["Alt+Enter", {}, "newline"],
    ["Mod+Enter", {}, "send"],
    ["Enter", { submitOnEnter: "never" }, "newline"],
    ["Mod+Enter", { submitOnEnter: "never" }, "send"],
    ["Composing+Enter", { suggestions: "rows" }, undefined],
    ["Enter", { suggestions: "rows" }, "accept"],
    ["Tab", { suggestions: "rows" }, "accept"],
    ["Shift+Tab", { suggestions: "rows" }, undefined],
    ["Shift+Enter", { suggestions: "rows" }, "newline"],
    ["Enter", { suggestions: "pending" }, "wait"],
    ["Tab", { suggestions: "pending" }, undefined],
    ["Escape", { suggestions: "pending" }, "dismiss"],
    ["Escape", { suggestions: "rows" }, undefined],
    ["Enter", { suggestions: "none" }, "send"],
    ["ArrowDown", { suggestions: "rows", canRecallNewer: true }, "next"],
    ["ArrowUp", { suggestions: "rows", canRecallOlder: true }, "previous"],
    ["ArrowUp", { suggestions: "pending", canRecallOlder: true }, "wait"],
    ["ArrowUp", { canRecallOlder: true }, "older"],
    ["Shift+ArrowUp", { canRecallOlder: true }, undefined],
    ["ArrowDown", { canRecallNewer: true }, "newer"],
    ["ArrowUp", {}, undefined],
    ["Alt+ArrowDown", { isBesideOpenableToken: true }, "open-token"],
    ["Alt+ArrowDown", {}, undefined],
    ["Mod+z", {}, "undo"],
    ["Shift+Mod+Z", {}, "redo"],
    ["Mod+y", {}, "redo"],
    ["Control+Enter", { submitOnEnter: "never" }, "send"],
    ["Control+z", {}, undefined],
    ["a", {}, undefined],
  ])("%s with %j does %s", (keys, patch, action) => {
    expect(press(keys, patch)).toBe(action);
  });
});
