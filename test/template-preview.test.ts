import { assert, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("template-preview");

it("keeps the template's default header padding inside the unpadded preview card", async () => {
  const page = await newPage();
  await page.goto("/");
  const padding = await page
    .locator(".astryx-layout-header > div")
    .first()
    .evaluate((element) => getComputedStyle(element).padding);
  assert.equal(padding, "16px");
  await page.close();
}, 60_000);
