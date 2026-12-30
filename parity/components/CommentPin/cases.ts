import type { CommentPinLookProps } from "#astryx-effect/CommentPin.ts";
import type { Case, Node } from "#parity/cases.ts";

type Props = Omit<CommentPinLookProps, "xstyle">;
declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly CommentPin: {
      readonly props: Props;
      readonly children: readonly [];
    };
  }
}

const participants = [
  { id: "ada", name: "Ada Lovelace" },
  { id: "grace", name: "Grace Hopper" },
  { id: "alan", name: "Alan Turing" },
  { id: "katherine", name: "Katherine Johnson" },
] as const;

const pin = (props: Partial<Props>): Node => ({
  component: "CommentPin",
  props: { label: "Open comments", participants, ...props },
  children: [],
});

export const cases: readonly Case[] = [
  {
    id: "comment-pin-single",
    width: 200,
    node: pin({ label: "Open one comment" }),
  },
  {
    id: "comment-pin-grouped-unread",
    width: 200,
    node: pin({
      label: "Open four comments, two unread",
      size: "md",
      threadCount: 4,
      unreadCount: 2,
    }),
  },
  {
    id: "comment-pin-highlighted",
    width: 200,
    node: pin({
      label: "Open selected comment",
      size: "lg",
      isHighlighted: true,
    }),
  },
  {
    id: "comment-pin-disabled",
    width: 200,
    node: pin({
      label: "Open archived comments",
      isDisabled: true,
      threadCount: 2,
    }),
  },
];
