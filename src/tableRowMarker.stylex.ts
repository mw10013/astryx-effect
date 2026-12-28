// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Copied from Astryx 0.7.35 `Table/table.stylex.ts`, which it keeps private:
 * the marker on each table row, so a cell's `:last-child` row test reads its
 * own `<tr>`, not the `<tbody>` or `<table>` around it.
 */

import * as stylex from "@stylexjs/stylex";

export const tableRowMarker: ReturnType<typeof stylex.defineMarker> =
  stylex.defineMarker();

/** A row of a `Table` with grid keys, whose cells draw its focus ring. */
export const gridRowMarker: ReturnType<typeof stylex.defineMarker> =
  stylex.defineMarker();
