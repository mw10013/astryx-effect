import { assert, describe, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("toast");

describe("Toast", () => {
  it("exposes both live regions before the first toast, lets a click through, and shows a toast that can be dismissed", async () => {
    const page = await newPage();
    await page.goto("/");
    const save = page.getByRole("button", { name: "Save" });
    const toast = page.getByRole("dialog", { name: "Saved" });
    await save.waitFor();

    const session = await page.context().newCDPSession(page);
    const { nodes } = await session.send("Accessibility.getFullAXTree");
    assert.sameMembers(
      nodes.flatMap(({ ignored, properties = [] }) =>
        properties
          .filter(({ name }) => !ignored && name === "live")
          .map(({ value }): unknown => value.value),
      ),
      ["polite", "assertive"],
    );

    await save.click({ timeout: 5000 });
    await toast.waitFor();
    await toast.getByRole("button", { name: "Dismiss notification" }).click();
    await toast.waitFor({ state: "detached" });
  }, 60_000);
});
