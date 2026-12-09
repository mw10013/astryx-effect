/** Draws every parity case with the port, in Effect UI. */
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import * as BrowserHost from "effect/ui/html/BrowserHost";
import * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

import { registerIcons } from "#astryx-effect/icons.ts";
import { neutralIcons } from "#astryx-effect/neutralIcons.ts";

import {
  type Case as CaseItem,
  CASES,
  type Child,
  folderOf,
  mergeKinds,
  type Node,
  type NodeOf,
  type NodeRegistry,
} from "./cases.ts";
import { ICONS, MARKER, MARKER_NAMES } from "./shared/icons.ts";

registerIcons(
  ICONS === "marker"
    ? Object.fromEntries(MARKER_NAMES.map((name) => [name, MARKER]))
    : neutralIcons,
);

/**
 * Draws a child: a component draws its children through it. A node draws as
 * content; a string stays a string.
 */
export interface Render<M> {
  (node: Node): View.Content<M>;
  (child: Child): View.Content<M> | string;
}

/**
 * How each node kind draws with the port. Each `components/<Name>/effect.ts`
 * exports its kinds' `renderers`, and `liveRenderers` for a kind whose
 * component owns state (an input's value, a modal dialog's open state), drawn
 * in a component that keeps it in its Model.
 */
export type Renderers = {
  readonly [K in keyof NodeRegistry]?: <M>(
    h: Html.H<M>,
    node: NodeOf<K>,
    render: Render<M>,
  ) => View.Content<M>;
};

type Draw = <M>(h: Html.H<M>, node: Node, render: Render<M>) => View.Content<M>;

const MODULES = import.meta.glob<{
  readonly renderers: Renderers;
  readonly liveRenderers?: Renderers;
}>("./components/*/effect.ts", { eager: true });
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

const drawNode = <M>(
  h: Html.H<M>,
  node: Node,
  isLive: boolean,
): View.Content<M> => {
  const draw = ((isLive ? LIVE_RENDERERS[node.component] : undefined) ??
    RENDERERS[node.component]) as Draw | undefined;
  if (draw === undefined) throw new Error(`no renderer for ${node.component}`);
  return draw(h, node, renderIn(h));
};

/** The callback a renderer draws its children with. */
const renderIn = <M>(h: Html.H<M>) =>
  ((child: Child) =>
    typeof child === "string" ? child : drawNode(h, child, false)) as Render<M>;

const Case = Html.component({
  name: "Case",
  props: Schema.Struct({ id: Schema.String, isLive: Schema.Boolean }),
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) => {
    const item = CASES.find(({ id }) => id === h.props.id);
    if (item === undefined) throw new Error(`no case ${h.props.id}`);
    return drawNode(h, item.node, h.props.isLive);
  },
});

const mount = (item: CaseItem, box: HTMLElement, isLive: boolean) => {
  BrowserHost.mount(Case, { id: item.id, isLive }, box, {
    head: false,
    key: item.id,
  }).pipe(Layer.launch, Effect.runFork);
};

export const draw = (item: CaseItem, box: HTMLElement) => {
  mount(item, box, false);
};

export const drawLive = (item: CaseItem, box: HTMLElement) => {
  mount(item, box, true);
};
