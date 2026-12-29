import { assert, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("text-area");

it("counts graphemes, describes the counter and allows typing past the limit", async () => {
  const page = await newPage();
  await page.goto("/");
  const input = page.getByRole("textbox", { name: "Summary" });
  const counter = page.locator(".astryx-text-area-counter");
  await input.fill("👩🏽‍💻abc");
  await page
    .getByRole("status")
    .filter({ hasText: "Near the character limit" })
    .waitFor({ state: "attached" });
  assert.strictEqual(await counter.textContent(), "4/5");
  assert.sameMembers(
    await input.evaluate(
      (element) =>
        element
          .getAttribute("aria-describedby")
          ?.split(" ")
          .map((id) => document.querySelector(`#${id}`)?.textContent) ?? [],
    ),
    ["One sentence", "4/5"],
  );
  await input.press("End");
  await input.pressSequentially("de");
  await page
    .getByRole("status")
    .filter({ hasText: "Character limit exceeded" })
    .waitFor({ state: "attached" });
  assert.strictEqual(await counter.textContent(), "6/5");
  assert.strictEqual(await input.getAttribute("aria-invalid"), "true");
  await input.press("Backspace");
  await counter.filter({ hasText: "5/5" }).waitFor();
  assert.isNull(await input.getAttribute("aria-invalid"));
  await page.close();
}, 60_000);
