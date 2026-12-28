import { SortableList } from "#astryx-effect/SortableList.ts";
import type { Renderers } from "#parity/effect.ts";

export const renderers: Renderers = {
  SortableList: (h, { props: { rows, ...props } }) =>
    SortableList(
      h,
      props,
      rows.map((row) => ({ ...row, id: row.label })),
    ),
};
