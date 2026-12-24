import { Pagination } from "#astryx-effect/Pagination.ts";
import type { DrawField } from "#behavior/effect.ts";

import { PAGES } from "./subject.ts";

export const draw: DrawField = (h, field) =>
  h.div.children(
    Pagination(h, {
      page: Number(field.value),
      totalPages: PAGES,
      isDisabled: field.isDisabled,
      onChange: (page) => field.changed(String(page)),
    }),
  );
