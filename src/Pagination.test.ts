import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as HtmlLocator from "effect/ui/html/testing/HtmlLocator";
import * as HtmlScene from "effect/ui/html/testing/HtmlScene";
import * as UiSchema from "effect/ui/UiSchema";

import {
  generatePageRange,
  Pagination,
  type PaginationProps,
} from "./Pagination.ts";

const Message = UiSchema.TaggedEnum({ PageChanged: { page: Schema.Number } });

/** A page held in the Model, as a consumer holds it, and shown beside the controls. */
const paged = (
  start: number,
  props: Omit<PaginationProps<never>, "page" | "onChange">,
) =>
  Html.component({
    name: "Paged",
    model: Schema.Struct({ page: Schema.Number }),
    message: Message,
  }).make({
    init: () => ({ page: start }),
    update: ($, { page }) => $.evolve({ page }),
    view: (h, model) =>
      h.div(
        h.output.children(`Showing page ${String(model.page)}`),
        Pagination(h, {
          ...props,
          page: model.page,
          onChange: (page) => Message.PageChanged({ page }),
        }),
      ),
  });

const button = (name: string) => HtmlLocator.role("button", { name });
const shown = HtmlLocator.role("status");

describe("Pagination", () => {
  it.effect("steps a cursor with no total, as saas' directory pages do", () =>
    Effect.gen(function* () {
      const s = yield* HtmlScene.make(
        paged(1, { hasMore: true, variant: "none", label: "Users pages" }),
        {},
      );
      s.expect(HtmlLocator.role("navigation", { name: "Users pages" }))
        .toExist()
        .expect(button("Go to previous page"))
        .toHaveAttribute("aria-disabled", "true")
        .click(button("Go to next page"))
        .expect(shown)
        .toHaveText("Showing page 2")
        .click(button("Go to previous page"))
        .expect(shown)
        .toHaveText("Showing page 1");
    }),
  );

  it.effect("stops at the last page of a cursor that has no more", () =>
    Effect.gen(function* () {
      const s = yield* HtmlScene.make(
        paged(3, { hasMore: false, variant: "none" }),
        {},
      );
      s.expect(button("Go to next page"))
        .toHaveAttribute("aria-disabled", "true")
        .expect(button("Go to previous page"))
        .toHaveAttribute("aria-disabled", false);
    }),
  );

  it.effect("goes to the page pressed and marks it current", () =>
    Effect.gen(function* () {
      const s = yield* HtmlScene.make(paged(1, { totalPages: 10 }), {});
      s.expect(button("Go to page 1"))
        .toHaveAttribute("aria-current", "page")
        .expect(button("Go to page 4"))
        .toHaveAttribute("aria-current", false)
        .click(button("Go to page 4"))
        .expect(shown)
        .toHaveText("Showing page 4")
        .expect(button("Go to page 4"))
        .toHaveAttribute("aria-current", "page")
        .expect(button("Go to page 4"))
        .toHaveText("4");
    }),
  );

  it.effect("moves by step, stopping at the last page", () =>
    Effect.gen(function* () {
      const s = yield* HtmlScene.make(
        paged(14, { totalPages: 20, step: 5, variant: "compact" }),
        {},
      );
      s.expect(HtmlLocator.role("navigation", { name: "Pagination" }))
        .toHaveText("Page 14 of 20")
        .click(button("Go forward 5 pages"))
        .expect(shown)
        .toHaveText("Showing page 19")
        .click(button("Go forward 5 pages"))
        .expect(shown)
        .toHaveText("Showing page 20")
        .expect(button("Go forward 5 pages"))
        .toHaveAttribute("aria-disabled", "true");
    }),
  );

  it.effect("jumps to the ends with first and last in compact", () =>
    Effect.gen(function* () {
      const s = yield* HtmlScene.make(
        paged(5, { totalPages: 12, variant: "compact", hasFirstLast: true }),
        {},
      );
      s.click(button("Go to last page"))
        .expect(shown)
        .toHaveText("Showing page 12")
        .click(button("Go to first page"))
        .expect(shown)
        .toHaveText("Showing page 1");
    }),
  );

  it.effect("counts the items on the page from totalItems", () =>
    Effect.gen(function* () {
      const s = yield* HtmlScene.make(
        paged(2, { totalItems: 1250, pageSize: 1000, variant: "count" }),
        {},
      );
      s.expect(HtmlLocator.role("navigation", { name: "Pagination" }))
        .toHaveText("1,001–1,250 of 1,250")
        .expect(button("Go to next page"))
        .toHaveAttribute("aria-disabled", "true");
    }),
  );

  it.effect("disables every control when isDisabled", () =>
    Effect.gen(function* () {
      const s = yield* HtmlScene.make(
        paged(2, { totalPages: 3, isDisabled: true }),
        {},
      );
      s.expect(button("Go to previous page"))
        .toBeDisabled()
        .expect(button("Go to page 3"))
        .toBeDisabled()
        .expect(button("Go to next page"))
        .toBeDisabled();
    }),
  );

  it("draws nothing for an empty total", () => {
    const h = Html.tags as unknown as Html.H<never>;
    const onChange = () => undefined as never;
    assert.isNull(Pagination(h, { page: 1, totalItems: 0, onChange }));
    assert.isNull(Pagination(h, { page: 1, totalPages: 0, onChange }));
  });

  it("keeps the first, the last and the current page's siblings", () => {
    assert.deepStrictEqual(generatePageRange(5, 10, 1), [
      1,
      "...",
      4,
      5,
      6,
      "...",
      10,
    ]);
    assert.deepStrictEqual(generatePageRange(1, 10, 1), [
      1,
      2,
      3,
      4,
      5,
      "...",
      10,
    ]);
    assert.deepStrictEqual(generatePageRange(10, 10, 1), [
      1,
      "...",
      6,
      7,
      8,
      9,
      10,
    ]);
    assert.deepStrictEqual(generatePageRange(3, 7, 1), [1, 2, 3, 4, 5, 6, 7]);
    assert.deepStrictEqual(generatePageRange(10, 20, 2), [
      1,
      "...",
      8,
      9,
      10,
      11,
      12,
      "...",
      20,
    ]);
  });
});
