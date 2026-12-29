import type { OverlayProps } from "#astryx-effect/Overlay.ts";
import type { Case, Node } from "#parity/cases.ts";
import { text } from "#parity/shared/cases.ts";

type Props = Pick<
  OverlayProps<never>,
  "align" | "position" | "scrim" | "showOn" | "isOpen"
>;

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Overlay: {
      readonly props: Props;
      readonly children: readonly [];
    };
  }
}

export const base = {
  component: "Card",
  props: { variant: "blue", width: 270, height: 108, padding: 4 },
  children: [],
} satisfies Node;
export const caption = text("Preview", { type: "label" });

const overlay = (props: Props): Node => ({
  component: "Overlay",
  props,
  children: [],
});

export const cases: readonly Case[] = [
  { id: "overlay-fill", width: 270, node: overlay({}) },
  {
    id: "overlay-bottom-light",
    width: 270,
    node: overlay({ position: "bottom", align: "center", scrim: "light" }),
  },
  {
    id: "overlay-top-transparent",
    width: 270,
    node: overlay({ position: "top", align: "start", scrim: false }),
  },
  {
    id: "overlay-controlled-closed",
    width: 270,
    node: overlay({ isOpen: false }),
  },
  {
    id: "overlay-focus-at-rest",
    width: 270,
    node: overlay({ showOn: "focus" }),
  },
];
