/** Draws every parity case with real Astryx, in React. */
import { registerIcons } from "@astryxdesign/core/Icon";
import { createElement, type ReactNode } from "react";
import { createRoot } from "react-dom/client";

import {
  type Case,
  type Child,
  folderOf,
  mergeKinds,
  type Node,
  type NodeOf,
  type NodeRegistry,
} from "./cases.ts";
import { glyphComponent } from "./shared/astryx.ts";
import { ICONS, MARKER, MARKER_NAMES } from "./shared/icons.ts";

// Astryx resolves the theme's glyph before a registered one, so the marker
// pass registers its glyph in place of the theme.
if (ICONS === "marker") {
  const marker = createElement(glyphComponent(MARKER), {
    width: "1em",
    height: "1em",
    "aria-hidden": true,
  });
  registerIcons(Object.fromEntries(MARKER_NAMES.map((name) => [name, marker])));
} else {
  await import("@astryxdesign/theme-neutral");
}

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

const MODULES = import.meta.glob<{
  readonly renderers: Renderers;
  readonly liveRenderers?: Renderers;
}>("./components/*/astryx.ts", { eager: true });
const byPath = (
  pick: (module: (typeof MODULES)[string]) => Renderers | undefined,
) =>
  Object.fromEntries(
    Object.entries(MODULES).map(([path, module]) => [path, pick(module)]),
  );
const RENDERERS = mergeKinds<Renderers>(byPath((m) => m.renderers));
const LIVE_RENDERERS = mergeKinds<Renderers>(byPath((m) => m.liveRenderers));

/** The folder that draws each node kind. */
export const KIND_FOLDERS: ReadonlyMap<string, string> = new Map(
  Object.entries(MODULES).flatMap(([path, module]) =>
    Object.keys({ ...module.renderers, ...module.liveRenderers }).map(
      (kind) => [kind, folderOf(path)] as const,
    ),
  ),
);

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
