import { assert, describe, it } from "@effect/vitest";
import type { Page } from "playwright";

import { clientPages } from "./browser.ts";

const newPage = clientPages("virtual-grid");

const LOOK = [
  "borderBlockEndColor",
  "borderBlockEndStyle",
  "borderBlockEndWidth",
  "borderInlineEndColor",
  "borderInlineEndStyle",
  "borderInlineEndWidth",
  "color",
  "fontFamily",
  "fontSize",
  "fontWeight",
  "lineHeight",
  "overflow",
  "paddingBlockEnd",
  "paddingBlockStart",
  "paddingInlineEnd",
  "paddingInlineStart",
  "textAlign",
  "textOverflow",
  "whiteSpace",
  "width",
] as const;

const cellLook = (
  page: Page,
  table: string,
  role: "cell" | "columnheader",
  name: string,
) =>
  page
    .getByRole("table", { name: table, exact: true })
    .getByRole(role, { name, exact: true })
    .evaluate((cell, names) => {
      const style = getComputedStyle(cell);
      return {
        ...Object.fromEntries(names.map((name) => [name, style[name]])),
        // A collapsed table border is half in the row above.
        height: Math.round(cell.getBoundingClientRect().height),
      };
    }, LOOK);

describe("VirtualGrid", () => {
  it("draws its headings and cells as Table does", async () => {
    const page = await newPage();
    await page.goto("/");
    await page.getByRole("table", { name: "Grid 0" }).waitFor();
    for (const look of ["0", "1", "2"]) {
      for (const [role, name] of [
        ["columnheader", "b"],
        ["cell", "b1"],
      ] as const) {
        assert.deepStrictEqual(
          await cellLook(page, `Grid ${look}`, role, name),
          await cellLook(page, `Table ${look}`, role, name),
          `${role} ${look}`,
        );
      }
    }
  }, 60_000);

  it("draws far cells on scroll, few at a time, under a header in place", async () => {
    const page = await newPage();
    await page.goto("/");
    const grid = page.getByRole("table", { name: "Grid 0" });
    const viewport = page.getByRole("group", { name: "Grid 0" });
    await viewport.evaluate((element) => {
      element.scrollTop = element.scrollHeight;
      element.scrollLeft = element.scrollWidth;
    });
    const last = grid.getByRole("cell", { name: "d1994999", exact: true });
    await last.waitFor();
    assert.isBelow(await grid.getByRole("cell").count(), 400);

    const heading = grid.getByRole("columnheader", {
      name: "d199",
      exact: true,
    });
    const [box, column, cell] = await Promise.all([
      viewport.boundingBox(),
      heading.boundingBox(),
      last.boundingBox(),
    ]);
    assert.strictEqual(column?.y, box?.y);
    assert.strictEqual(column?.x, cell?.x);

    // One focus ring, on the box around the viewport, over the header.
    await viewport.press("Home");
    assert.deepStrictEqual(
      await viewport.evaluate((element) => {
        const { parentElement } = element;
        if (parentElement === null) throw new Error("no box");
        return [
          getComputedStyle(element).outlineStyle,
          getComputedStyle(parentElement, "::after").outlineStyle,
        ];
      }),
      ["none", "solid"],
    );
  }, 60_000);
});
