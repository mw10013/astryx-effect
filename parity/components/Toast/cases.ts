import type { ToastProps as PortToastProps } from "#astryx-effect/Toast.ts";
import type { Case, Node, NodeOf } from "#parity/cases.ts";
import { LONG } from "#parity/shared/cases.ts";

type ButtonProps = NodeOf<"Button">["props"];

/**
 * One toast's card drawn in place, held still: Astryx's `Toast` with its
 * timer off, and the port's `Toast`, the card its `ToastViewport` draws.
 * `endContent` is buttons.
 */
type ToastProps = Pick<PortToastProps<never>, "type" | "isExiting"> & {
  readonly body: string;
  readonly endContent?: readonly ButtonProps[] | undefined;
};

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Toast: {
      readonly props: ToastProps;
      readonly children: readonly [];
    };
  }
}

const toast = (props: Partial<ToastProps> = {}): Node => ({
  component: "Toast",
  props: { body: "Changes saved", ...props },
  children: [],
});
const UNDO = [
  { label: "Undo", variant: "ghost" },
] as const satisfies ButtonProps[];

export const cases: readonly Case[] = [
  ...(["info", "error"] as const).flatMap((type): Case[] => [
    { id: `toast-${type}`, width: 440, node: toast({ type }) },
    {
      id: `toast-${type}-end-content`,
      width: 440,
      node: toast({ type, body: "Message archived", endContent: UNDO }),
    },
    {
      id: `toast-${type}-close-hover`,
      width: 440,
      node: toast({ type }),
      state: { pseudo: "hover", target: "Dismiss notification" },
    },
  ]),
  {
    id: "toast-close-focus-visible",
    width: 440,
    node: toast(),
    state: { pseudo: "focus-visible", target: "Dismiss notification" },
  },
  // The card as it leaves, before the viewport drops it.
  {
    id: "toast-exiting",
    width: 440,
    node: toast({ isExiting: true }),
    drawsNothing: true,
  },
  // A long message wraps; the close button stays on the first line.
  { id: "toast-long", width: 440, node: toast({ body: LONG }) },
  // Narrower than the card's 400px: the card shrinks with its box.
  { id: "toast-narrow", width: 280, node: toast({ body: LONG }) },
];
