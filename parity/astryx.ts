/** Draws every parity case with real Astryx, in React. */
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";

import type { Case, Child, Node, NodeOf, NodeRegistry } from "./cases.ts";

/** Draws a child: a component draws its children through it. */
export type Render = (child: Child) => ReactNode;

/**
 * How each node kind draws with Astryx's React components. Each
 * `components/<Name>/astryx.ts` exports its kinds' `renderers`, and
 * `liveRenderers` for a kind whose component owns state (an input's value, a
 * modal dialog's open state), drawn in a component that keeps it.
 */
export type Renderers = {
  readonly [K in keyof NodeRegistry]?: (
    node: NodeOf<K>,
    render: Render,
  ) => ReactNode;
};

type Draw = (node: Node, render: Render) => ReactNode;

const RENDERERS: Renderers = {};
const LIVE_RENDERERS: Renderers = {};
for (const { renderers, liveRenderers } of Object.values(
  import.meta.glob<{
    readonly renderers: Renderers;
    readonly liveRenderers?: Renderers;
  }>("./components/*/astryx.ts", { eager: true }),
)) {
  Object.assign(RENDERERS, renderers);
  Object.assign(LIVE_RENDERERS, liveRenderers);
}

const drawNode = (node: Node, isLive: boolean): ReactNode => {
  const draw = ((isLive ? LIVE_RENDERERS[node.component] : undefined) ??
    RENDERERS[node.component]) as Draw | undefined;
  if (draw === undefined) throw new Error(`no renderer for ${node.component}`);
  return draw(node, render);
};

const render: Render = (child) =>
  typeof child === "string" ? child : drawNode(child, false);

export const draw = (item: Case, box: HTMLElement) => {
  createRoot(box).render(drawNode(item.node, false));
};

export const drawLive = (item: Case, box: HTMLElement) => {
  createRoot(box).render(drawNode(item.node, true));
};
