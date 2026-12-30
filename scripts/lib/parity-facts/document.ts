/** The snapshot's columns, read by node. */
import { rectOf } from "./geometry.ts";
import {
  type Captured,
  type Extra,
  EXTRA_ATTRIBUTE,
  type StyleName,
  STYLES,
} from "./snapshot.ts";

/** CSS lengths carry their unit, which `Number` rejects. */
export const pixels = (value: string) =>
  // oxlint-disable-next-line unicorn/prefer-number-coercion -- "12px"
  Number.parseFloat(value) || 0;

export type Style = (name: StyleName) => string;

export const documentOf = ({ snapshot, extras }: Captured) => {
  const [document] = snapshot.documents;
  if (document === undefined) throw new Error("the snapshot has no document");
  const { nodes, layout, textBoxes } = document;
  const text = (index: number | undefined) =>
    index === undefined || index < 0 ? "" : (snapshot.strings[index] ?? "");
  const rows = new Map<number, number>();
  layout.nodeIndex.forEach((node, row) => {
    if (!rows.has(node)) rows.set(node, row);
  });
  const parent = (node: number) => nodes.parentIndex?.[node] ?? -1;
  const type = (node: number) => nodes.nodeType?.[node] ?? 0;
  const tag = (node: number) => text(nodes.nodeName?.[node]);
  const attributes = (node: number) => {
    const list = nodes.attributes?.[node] ?? [];
    const found: Record<string, string> = {};
    for (let index = 0; index < list.length; index += 2) {
      found[text(list[index])] = text(list[index + 1]);
    }
    return found;
  };
  const style = (node: number): Style => {
    const values = layout.styles[rows.get(node) ?? -1];
    return (name) => text(values?.[STYLES.indexOf(name)]);
  };
  const boundsOfRow = (row: number) => {
    const [x = 0, y = 0, width = 0, height = 0] = layout.bounds[row] ?? [];
    return rectOf(x, y, x + width, y + height);
  };
  const bounds = (node: number) => boundsOfRow(rows.get(node) ?? -1);
  /** The nearest ancestor that has a box. */
  const up = (node: number) => {
    let ancestor = parent(node);
    while (ancestor >= 0 && !rows.has(ancestor)) ancestor = parent(ancestor);
    return ancestor;
  };
  const extra = (node: number): Extra => {
    const key = attributes(node)[EXTRA_ATTRIBUTE];
    return key === undefined ? {} : (extras[Number(key)] ?? {});
  };
  /** `badge` or `avatar img`, from the nearest `astryx-*` class. */
  const label = (node: number) => {
    for (let at = node; at >= 0; at = parent(at)) {
      const found = attributes(at);
      const owner = (found.class ?? "")
        .split(/\s+/u)
        .find((name) => name.startsWith("astryx-"));
      if (owner !== undefined) {
        const suffix = at === node ? "" : ` ${tag(node).toLowerCase()}`;
        return `${owner.slice("astryx-".length)}${suffix}`;
      }
      if (found["data-case"] !== undefined) break;
    }
    return tag(node).toLowerCase();
  };
  return {
    layout,
    textBoxes,
    text,
    parent,
    type,
    tag,
    attributes,
    style,
    bounds,
    boundsOfRow,
    up,
    extra,
    label,
  };
};

export type Document = ReturnType<typeof documentOf>;
