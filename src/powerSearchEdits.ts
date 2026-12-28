// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * The edits a `PowerSearch` holds while the app's filters may change under
 * them, after Astryx 0.7.35 `PowerSearch/powerSearchSheetUtils.ts` and
 * `replayDraftEdits`.
 */

import * as Schema from "effect/Schema";

import { PowerSearchFilter } from "./powerSearchConfig.ts";

const isSameFilter = Schema.toEquivalence(PowerSearchFilter);
export const isSameFilters = Schema.toEquivalence(
  Schema.Array(PowerSearchFilter),
);

/** Where `filter` is now: at `preferred` still, else its first place, else -1. */
export const indexOfFilter = (
  filters: readonly PowerSearchFilter[],
  filter: PowerSearchFilter,
  preferred = -1,
): number => {
  const atPreferred = filters[preferred];
  return atPreferred !== undefined && isSameFilter(atPreferred, filter)
    ? preferred
    : filters.findIndex((other) => isSameFilter(other, filter));
};

export const FilterEdit = Schema.Union([
  Schema.Struct({ type: Schema.Literal("add"), filter: PowerSearchFilter }),
  Schema.Struct({
    type: Schema.Literal("edit"),
    from: PowerSearchFilter,
    to: PowerSearchFilter,
  }),
  Schema.Struct({
    type: Schema.Literal("remove"),
    filters: Schema.Array(PowerSearchFilter),
  }),
]);
export type FilterEdit = typeof FilterEdit.Type;

export interface FilterChange {
  readonly filters: readonly PowerSearchFilter[];
  readonly changeType: FilterEdit["type"];
  readonly index: number;
}

const applyEdit = (
  filters: readonly PowerSearchFilter[],
  edit: FilterEdit,
): FilterChange | undefined => {
  if (edit.type === "add")
    return {
      filters: [...filters, edit.filter],
      changeType: "add",
      index: filters.length,
    };
  if (edit.type === "edit") {
    const index = indexOfFilter(filters, edit.from);
    return index === -1
      ? undefined
      : { filters: filters.with(index, edit.to), changeType: "edit", index };
  }
  const removed = new Set<number>();
  for (const filter of edit.filters) {
    const index = filters.findIndex(
      (other, at) => !removed.has(at) && isSameFilter(other, filter),
    );
    if (index !== -1) removed.add(index);
  }
  return removed.size === 0
    ? undefined
    : {
        filters: filters.filter((_, at) => !removed.has(at)),
        changeType: "remove",
        index: Math.min(...removed),
      };
};

/** The change each edit makes to `filters`, leaving out one whose filter is gone. */
export const replayEdits = (
  filters: readonly PowerSearchFilter[],
  edits: readonly FilterEdit[],
): readonly FilterChange[] => {
  const changes: FilterChange[] = [];
  for (const edit of edits) {
    const change = applyEdit(changes.at(-1)?.filters ?? filters, edit);
    if (change !== undefined) changes.push(change);
  }
  return changes;
};
