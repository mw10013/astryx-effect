import { assert, describe, it } from "@effect/vitest";
import { chromium, firefox, webkit } from "playwright";

import { clientPages } from "./browser.ts";

for (const engine of [chromium, webkit, firefox]) {
  for (const [fixture, role, name] of [
    ["info-tip", "button", "More information"],
    ["segmented-control", "radio", "Last month"],
    ["item", "link", "Profile"],
  ] as const) {
    describe(`${engine.name()} ${fixture}`, () => {
      const newPage = clientPages(fixture, engine);

      it("accepts a touch 21px from the center", async () => {
        const page = await newPage({ hasTouch: true });
        await page.goto(role === "radio" ? "/?icon" : "/");
        const target = page.getByRole(role, { name, exact: true });
        await target.waitFor();
        await page.locator("body").evaluate((body) => {
          body.style.padding = "60px";
        });
        const point = await target.evaluate((node) => {
          const box = (node.closest("li") ?? node).getBoundingClientRect();
          const x = box.x + box.width / 2;
          const y = box.y + box.height / 2 + (node.closest("li") ? -21 : 21);
          return {
            x,
            y,
            hit: node.contains(document.elementFromPoint(x, y)),
            height: box.height,
          };
        });
        assert.isTrue(point.hit, JSON.stringify(point));
        if (role === "radio") {
          const year = page.getByRole("radio", { name: "Year" });
          assert.isTrue(
            await year.evaluate((node) => {
              const box = node.getBoundingClientRect();
              return node.contains(
                document.elementFromPoint(
                  box.x + box.width / 2 + 21,
                  box.y + box.height / 2,
                ),
              );
            }),
            "outer edge of the last icon",
          );
        }
        if (role === "link") {
          const tip = page.getByRole("button", { name: "More information" });
          assert.isTrue(
            await tip.evaluate((node) => {
              const box = node.getBoundingClientRect();
              return (
                document
                  .elementFromPoint(
                    box.x + box.width / 2,
                    box.y + box.height / 2 - 21,
                  )
                  ?.closest("li") === node.closest("li")?.previousElementSibling
              );
            }),
            "tip overlaps the preceding row",
          );
          const links = await target.evaluate((node) => {
            const row = node.closest("li");
            const first = row?.getBoundingClientRect();
            const second = row?.nextElementSibling?.getBoundingClientRect();
            if (!first || !second) return [];
            const gap = second.top - first.bottom;
            return [0, 0.5].map(
              (part) =>
                document
                  .elementFromPoint(
                    first.x + first.width / 2,
                    first.bottom + part * gap,
                  )
                  ?.closest("a")?.hash,
            );
          });
          assert.deepStrictEqual(links, ["#profile", "#account"]);
        }
        await page.touchscreen.tap(point.x, point.y);
        if (role === "link")
          await page.waitForURL("**/#profile", { timeout: 3000 });
        else
          assert.strictEqual(
            await target.getAttribute(
              role === "button" ? "aria-expanded" : "aria-checked",
            ),
            "true",
          );
      }, 60_000);
    });
  }
}
