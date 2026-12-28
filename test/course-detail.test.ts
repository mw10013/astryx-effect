import { describe, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

describe("CourseDetail", () => {
  const newPage = clientPages("course-detail");

  it("moves the finish date with the pace, and keeps both starts' picks", async () => {
    const page = await newPage();
    await page.goto("/");
    await page
      .getByText("At 7 h/week — 6 weeks · finish around Apr 13")
      .waitFor();
    await page.getByRole("slider", { name: "Weekly pace" }).press("End");
    const fastest = page.getByText(
      "At 12 h/week — 4 weeks · finish around Mar 30",
    );
    await fastest.waitFor();
    const cohort = page.getByRole("radio", { name: "Cohort", exact: true });
    await cohort.click();
    await fastest.waitFor({ state: "detached" });
    await page.getByRole("radio", { name: /April 7/u }).click();
    await page.getByRole("radio", { name: "Self-paced" }).click();
    await fastest.waitFor();
    await cohort.click();
    await page
      .getByRole("radio", { name: /April 7/u, checked: true })
      .waitFor();
  });
});
