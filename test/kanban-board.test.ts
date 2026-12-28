import { assert, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";
const newPage = clientPages("kanban-board");
it("moves a task by keyboard and menu", async () => {
  const page = await newPage();
  page.setDefaultTimeout(10_000);
  await page.goto("/");
  const handle = page.getByRole("button", {
    name: "Reorder Draft project kickoff brief",
  });
  await handle.press("Space");
  await handle.press("ArrowRight");
  await handle.press("Space");
  const column = (name: string) =>
    page.getByRole("list", { name }).filter({ has: handle });
  await column("In progress").waitFor();
  await column("In progress")
    .getByRole("button", { name: "Work item actions" })
    .first()
    .click();
  await page.getByRole("menuitem", { name: "Move to Done" }).click();
  await column("Done").waitFor();
  assert.equal(await handle.count(), 1);
  await page.close();
}, 30_000);
