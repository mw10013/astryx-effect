import { assert, describe, it } from "@effect/vitest";
import { chromium, firefox, webkit } from "playwright";

import { clientPages } from "./browser.ts";

for (const engine of [chromium, webkit, firefox]) {
  for (const [fixture, role, choices] of [
    [
      "item",
      "checkbox",
      [
        ["Digest", ".astryx-checkbox-input > div:first-child"],
        ["SMS", ".astryx-checkbox-list-item"],
      ],
    ],
    ["radio-list", "radio", [["Free", ".astryx-radio-list-item"]]],
  ] as const) {
    describe(`${engine.name()} ${role}`, () => {
      const newPage = clientPages(fixture, engine);

      it("prevents selection on the row only while a finger holds its indicator", async () => {
        const page = await newPage({ hasTouch: true });
        await page.goto("/");
        for (const [name, selector] of choices) {
          const control = page.getByRole(role, { name, exact: true });
          const row = page.locator(selector).filter({ has: control });
          const selection = () =>
            row.evaluate((node) => getComputedStyle(node).userSelect);
          const rest = await selection();
          assert.notEqual(rest, "none");
          const pointer = (type: string, pointerType: string) =>
            control.evaluate(
              (node, event) => {
                node.dispatchEvent(
                  new PointerEvent(event.type, {
                    bubbles: true,
                    pointerId: 2,
                    pointerType: event.pointerType,
                    isPrimary: true,
                  }),
                );
              },
              { type, pointerType },
            );
          for (const [pointerType, end] of [
            ["touch", "pointerup"],
            ["touch", "pointercancel"],
            ["pen", "pointerup"],
            ["mouse", "pointerup"],
          ] as const) {
            await pointer("pointerdown", pointerType);
            assert.equal(
              await selection(),
              pointerType === "mouse" ? rest : "none",
            );
            await pointer(end, pointerType);
            assert.equal(await selection(), rest);
          }
          await control.tap();
          assert.isTrue(await control.isChecked());
        }
      }, 30_000);
    });
  }
}
