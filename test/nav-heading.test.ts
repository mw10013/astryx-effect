import { assert, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("nav-heading");

for (const [region, title, links, menuItem, target] of [
  [
    "Top heading",
    "Analytics",
    [
      ["Suite", "#suite"],
      ["Analytics", "#analytics"],
      ["Reports", "#reports"],
    ],
    "Dashboard",
    "#dashboard",
  ],
  [
    "Side heading",
    "People",
    [
      ["Directory", "#directory"],
      ["People", "#people"],
      ["Teams", "#teams"],
    ],
    "Groups",
    "#groups",
  ],
] as const) {
  it(`keeps ${title}'s links independent of its menu`, async () => {
    const page = await newPage();
    await page.goto("/");
    const heading = page.getByRole("region", { name: region });
    const menu = page.getByRole("menu");
    for (const [name, href] of links) {
      await heading.getByRole("link", { name, exact: true }).click();
      await page.waitForURL(`**/${href}`);
      assert.isFalse(await menu.isVisible());
    }
    const trigger = heading.getByRole("button", {
      name: `${title}, Open menu`,
    });
    await trigger.press("Enter");
    await menu.waitFor();
    await page.keyboard.press("Escape");
    await menu.waitFor({ state: "hidden" });
    assert.isTrue(
      await trigger.evaluate((element) => element === document.activeElement),
    );
    await trigger.press("Enter");
    await menu.waitFor();
    await page.getByRole("menuitem", { name: menuItem }).click();
    await page.waitForURL(`**/${target}`);
    await menu.waitFor({ state: "hidden" });
  }, 60_000);
}
