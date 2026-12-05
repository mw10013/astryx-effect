import type {
  VisuallyHiddenElement,
  VisuallyHiddenProps,
} from "#astryx-effect/VisuallyHidden.ts";
import type { Case, Child, Node } from "#parity/cases.ts";
import { hstack, ringRoom, text, W } from "#parity/shared/cases.ts";

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly VisuallyHidden: {
      readonly props: VisuallyHiddenProps<VisuallyHiddenElement>;
      readonly children: readonly Child[];
    };
  }
}

const hidden = (
  children: string,
  props: VisuallyHiddenProps<VisuallyHiddenElement> = {},
): Node => ({ component: "VisuallyHidden", props, children: [children] });

// Each case draws visible text beside the hidden node, so a node that took
// any space or showed any ink would move or mark the screenshot.
export const cases: readonly Case[] = [
  {
    id: "visually-hidden-inline",
    width: W,
    node: hstack(
      { gap: 0 },
      text("Before"),
      hidden("A long sentence only a screen reader hears"),
      text("After"),
    ),
  },
  {
    id: "visually-hidden-block",
    width: W,
    node: hstack(
      { gap: 2 },
      text("Before"),
      hidden("Moved the task to Done", { as: "div" }),
      text("After"),
    ),
  },
  {
    // The hidden words complete the link's name; the focus ring hugs only
    // the visible ones.
    id: "visually-hidden-in-link-focus-visible",
    width: W,
    node: ringRoom({
      component: "Link",
      props: { href: "#pricing" },
      children: ["Read more", hidden(" about pricing")],
    }),
    state: { pseudo: "focus-visible", target: "Read more about pricing" },
  },
];
