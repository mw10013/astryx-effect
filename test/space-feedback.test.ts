import { assert, describe, it } from "@effect/vitest";
import { chromium, firefox, webkit } from "playwright";

import { clientPages } from "./browser.ts";

for (const engine of [chromium, webkit, firefox]) {
  describe(engine.name(), () => {
    const newPage = clientPages("press-feedback", engine);

    it("paints Space on the focused action and leaves activation to keyup", async () => {
      const page = await newPage({ hasTouch: true, reducedMotion: "reduce" });
      page.setDefaultTimeout(5000);
      await page.goto("/");
      const call = page.getByRole("button", { name: "Call" });
      const paint = page.locator('[data-astryx-press="on"]');
      const opacity = () =>
        call.evaluate((node) => getComputedStyle(node, "::before").opacity);
      await call.focus();
      assert.equal(await opacity(), "0");
      await page.keyboard.down("Space");
      assert.equal(await opacity(), "1");
      assert.equal(await paint.count(), 1);
      assert.equal(await page.locator("output").textContent(), "");
      await page.keyboard.up("Space");
      await page.locator("output").filter({ hasText: "call" }).waitFor();
      assert.equal(await page.locator("output").textContent(), "call");
      assert.equal(await opacity(), "0");

      await page.getByRole("button", { name: "Plan" }).focus();
      await page.keyboard.down("Space");
      assert.isTrue(
        await paint.evaluate((node) =>
          node.classList.contains("astryx-clickable-card"),
        ),
      );
      await call.focus();
      assert.equal(await paint.count(), 0);
      await page.keyboard.up("Space");

      for (const name of ["Mute", "Terms", "Call"]) {
        const control = page.getByRole(name === "Terms" ? "link" : "button", {
          name,
          exact: true,
        });
        if (name === "Call")
          await call.evaluate((node) => {
            node.addEventListener(
              "keydown",
              (event) => {
                event.preventDefault();
              },
              { once: true },
            );
          });
        await control.focus();
        await page.keyboard.down("Space");
        assert.equal(await paint.count(), 0, name);
        await page.keyboard.up("Space");
      }
    }, 30_000);
  });
}
