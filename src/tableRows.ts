/**
 * The rows a `Table` has, in order: group headings, items at every tree level
 * and open detail panels. Striping, `aria-rowindex`, tree positions,
 * select-all, row numbers, keyboard focus and windowing all read this list.
 */

export interface TableGroupRow<T> {
  readonly _tag: "Group";
  /** Unique among the table's rows of every kind, unlike an item's own key. */
  readonly key: string;
  readonly group: string;
  /** The group's root items, whether or not it is collapsed. */
  readonly items: readonly T[];
  readonly isExpanded: boolean;
  readonly level: number;
  readonly parentKey: null;
  readonly posInSet: number;
  readonly setSize: number;
  readonly parity: "odd" | "even";
}

export interface TableItemRow<T> {
  readonly _tag: "Item";
  readonly key: string;
  readonly item: T;
  /** The item's place among the item rows shown, from 0. */
  readonly index: number;
  readonly level: number;
  /** The tree row or group heading above it. */
  readonly parentKey: string | null;
  readonly posInSet: number;
  readonly setSize: number;
  /** Whether its tree branch is open; `undefined` on a leaf. */
  readonly isExpanded: boolean | undefined;
  /** Whether its detail panel is open; `undefined` without one. */
  readonly isPanelOpen: boolean | undefined;
  readonly parity: "odd" | "even";
}

export interface TablePanelRow<T> {
  readonly _tag: "Panel";
  readonly key: string;
  readonly item: T;
  readonly level: number;
  /** The row it opens under. */
  readonly parentKey: string;
}

export type TableRow<T> = TableGroupRow<T> | TableItemRow<T> | TablePanelRow<T>;

export interface TableRowsOptions<T> {
  readonly data: readonly T[];
  readonly keyOf: (item: T) => string;
  readonly groups?:
    | {
        readonly groupBy: (item: T) => string;
        readonly collapsedGroups: readonly string[];
        readonly groupOrder?: readonly string[] | undefined;
      }
    | undefined;
  readonly tree?:
    | {
        readonly getChildren: (item: T) => readonly T[] | undefined;
        readonly expandedKeys: readonly string[];
        readonly getIsItemExpandable?: ((item: T) => boolean) | undefined;
      }
    | undefined;
  readonly panels?:
    | {
        readonly expandedKeys: readonly string[];
        readonly getIsItemExpandable?: ((item: T) => boolean) | undefined;
      }
    | undefined;
}

const itemRowKey = (key: string) => `item:${key}`;
const groupRowKey = (group: string) => `group:${group}`;
const panelRowKey = (key: string) => `panel:${key}`;

/** Every item of `data`, with its descendants, whether or not a row shows it. */
export const tableItems = <T>(
  data: readonly T[],
  getChildren?: (item: T) => readonly T[] | undefined,
  ancestors: readonly T[] = [],
): readonly T[] =>
  getChildren === undefined
    ? data
    : data.flatMap((item) => {
        const path = [...ancestors, item];
        const children = (getChildren(item) ?? []).filter(
          (child) => !path.includes(child),
        );
        return [item, ...tableItems(children, getChildren, path)];
      });

const groupItems = <T>(
  data: readonly T[],
  { groupBy, groupOrder = [] }: NonNullable<TableRowsOptions<T>["groups"]>,
): ReadonlyMap<string, readonly T[]> => {
  const groups = Map.groupBy(data, groupBy);
  const order = new Set([
    ...groupOrder.filter((group) => groups.has(group)),
    ...groups.keys(),
  ]);
  return new Map([...order].map((group) => [group, groups.get(group) ?? []]));
};

export const tableRows = <T>(
  options: TableRowsOptions<T>,
): readonly TableRow<T>[] => {
  const { data, keyOf, groups, tree, panels } = options;
  const branches = new Set(tree?.expandedKeys);
  const open = new Set(panels?.expandedKeys);
  const collapsed = new Set(groups?.collapsedGroups);
  const rows: TableRow<T>[] = [];
  const used = new Set<string>();
  let index = 0;
  let striped = 0;
  const parity = () => (striped++ % 2 === 0 ? "odd" : "even");

  const addItems = (
    items: readonly T[],
    level: number,
    parentKey: string | null,
    ancestors: ReadonlySet<string>,
  ) => {
    for (const [position, item] of items.entries()) {
      const own = keyOf(item);
      const key = itemRowKey(own);
      if (used.has(key))
        throw new Error(
          `Table: two rows have the key "${own}". Each item, a tree's nested ones too, needs its own idKey`,
        );
      used.add(key);
      const path = new Set([...ancestors, own]);
      const children = (tree?.getChildren(item) ?? []).filter(
        (child) => !path.has(keyOf(child)),
      );
      const isBranch =
        tree !== undefined &&
        (children.length > 0 || tree.getIsItemExpandable?.(item) === true);
      const isExpanded = isBranch ? branches.has(own) : undefined;
      const hasPanel =
        panels !== undefined && panels.getIsItemExpandable?.(item) !== false;
      const isPanelOpen = hasPanel ? open.has(own) : undefined;
      rows.push({
        _tag: "Item",
        key,
        item,
        index: index++,
        level,
        parentKey,
        posInSet: position + 1,
        setSize: items.length,
        isExpanded,
        isPanelOpen,
        parity: parity(),
      });
      if (isPanelOpen === true)
        rows.push({
          _tag: "Panel",
          key: panelRowKey(own),
          item,
          level: level + 1,
          parentKey: key,
        });
      if (isExpanded === true) addItems(children, level + 1, key, path);
    }
  };

  if (groups === undefined) {
    addItems(data, 1, null, new Set());
    return rows;
  }
  const grouped = groupItems(data, groups);
  for (const [position, [group, items]] of [...grouped].entries()) {
    const key = groupRowKey(group);
    const isExpanded = !collapsed.has(group);
    rows.push({
      _tag: "Group",
      key,
      group,
      items,
      isExpanded,
      level: 1,
      parentKey: null,
      posInSet: position + 1,
      setSize: grouped.size,
      parity: parity(),
    });
    if (isExpanded) addItems(items, 2, key, new Set());
  }
  return rows;
};
