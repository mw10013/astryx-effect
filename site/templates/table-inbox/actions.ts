import * as stylex from "@stylexjs/stylex";
import { type Glyph, svg } from "astryx-effect/glyph.ts";
import { Icon } from "astryx-effect/Icon.ts";
import * as Schema from "effect/Schema";
import type * as Html from "effect/ui/html/Html";
import {
  Archive as ArchiveSvg,
  FolderDown as FolderDownSvg,
  Trash2 as Trash2Svg,
  Undo2 as Undo2Svg,
} from "lucide-static";

import type { Conversation } from "./data.ts";

export const Action = Schema.Literals(["archive", "move", "delete", "reply"]);
export type Action = typeof Action.Type;

interface ActionLook {
  readonly label: string;
  readonly icon: Glyph;
}

export const ACTION: Record<Action, ActionLook> = {
  archive: { label: "Archive", icon: svg(ArchiveSvg) },
  move: { label: "Move to folder", icon: svg(FolderDownSvg) },
  delete: { label: "Delete", icon: svg(Trash2Svg) },
  reply: { label: "Reply", icon: svg(Undo2Svg) },
};

export const ROW_ACTIONS = Action.literals;

/** All that a stacked row has room for. */
export const STACKED_ROW_ACTIONS: readonly Action[] = ["archive", "delete"];

/** The actions on a whole thread; a reply answers one message. */
export const THREAD_ACTIONS: readonly Action[] = ["archive", "move", "delete"];

const styles = stylex.create({
  mirror: {
    transform: { default: null, ':is([dir="rtl"] *)': "scaleX(-1)" },
  },
});

/** An icon that points along the reading order. */
export const DirectionalIcon = <M>(h: Html.H<M>, icon: Glyph) =>
  Icon(h, { icon, size: "sm", xstyle: styles.mirror });

export const ActionIcon = <M>(h: Html.H<M>, action: Action) =>
  action === "reply"
    ? DirectionalIcon(h, ACTION.reply.icon)
    : Icon(h, { icon: ACTION[action].icon, size: "sm" });

/** What an action is about: one conversation, or `undefined`, the selection. */
type Target = Conversation | undefined;

const nameOf = (target: Target) =>
  target === undefined ? "the selected conversations" : `“${target.subject}”`;

export const actionToast = (action: Action, target: Target) => ({
  body: `Demo: ${ACTION[action].label} would run on ${nameOf(target)} here`,
  uniqueID: `${action}-${target?.id ?? "selection"}`,
});

export const deletionToast = (target: Target) => ({
  body: `Demo: ${nameOf(target)} would be deleted here`,
  uniqueID: `delete-${target?.id ?? "selection"}`,
});

export const deletionTitle = (target: Target) => `Delete ${nameOf(target)}?`;
