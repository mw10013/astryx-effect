import { assert, describe, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("phone-dates");
const phone = {
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  reducedMotion: "reduce" as const,
};

describe("Phone date and time pickers", () => {
  it("draws native controls, rejects unavailable dates, and submits one date-time value", async () => {
    const page = await newPage(phone);
    page.setDefaultTimeout(6000);
    await page.goto("/");
    const date = page.locator('input[type="date"]');
    const time = page
      .getByLabel("Appointment time", { exact: true })
      .and(page.locator('input[type="time"]'));
    await date.fill("2026-06-12");
    await page.getByText("Choose an available date", { exact: true }).waitFor();
    await date.fill("2026-06-13");
    await page
      .getByText("Choose an available date", { exact: true })
      .waitFor({ state: "hidden" });
    await time.fill("09:15:32");
    await date.fill("2026-06-12");
    await page.getByText("Choose an available date", { exact: true }).waitFor();
    assert.isFalse(
      await date.evaluate((element: HTMLInputElement) =>
        element.checkValidity(),
      ),
    );
    await date.fill("2026-06-13");
    const form = page.locator("form");
    await page.waitForFunction(() => {
      const form = document.querySelector("form");
      return (
        form !== null &&
        new FormData(form).get("appointment") === "2026-06-13T09:15:32"
      );
    });
    assert.deepEqual(
      await form.evaluate((node: HTMLFormElement) =>
        new FormData(node).getAll("appointment"),
      ),
      ["2026-06-13T09:15:32"],
    );
    const nativeTime = page.locator('input[type="time"][name="native-time"]');
    assert.equal(await nativeTime.inputValue(), "09:15:32");
  }, 30_000);

  it("keeps the zoned calendar day and the existing nested form names", async () => {
    const page = await newPage(phone);
    page.setDefaultTimeout(6000);
    await page.goto("/?zoned");
    const nativeDate = page.locator('input[type="date"]');
    await nativeDate.waitFor();
    assert.equal(await nativeDate.inputValue(), "2026-06-13");
    assert.equal(await nativeDate.getAttribute("min"), "2026-06-13");

    await page.goto("/?zoned&sheet&legacy");
    await page
      .getByRole("button", { name: "Appointment", exact: true })
      .waitFor();
    assert.deepEqual(
      await page.locator("form").evaluate((form: HTMLFormElement) => {
        const data = new FormData(form);
        return [data.get("legacy-date"), data.get("legacy-time")];
      }),
      ["2026-06-13", ""],
    );
  }, 30_000);

  it("uses the kit calendar and time field inside phone sheets", async () => {
    const page = await newPage(phone);
    page.setDefaultTimeout(6000);
    await page.goto("/?sheet");
    const calendars = page.getByRole("button", {
      name: "Open calendar",
      exact: true,
    });
    await calendars.first().tap();
    const date = page.getByRole("dialog", { name: "Choose date", exact: true });
    await date.getByRole("button", { name: /June 10, 2026/u }).tap();
    await date.waitFor({ state: "hidden" });

    await page.getByRole("button", { name: /^Stay:/u }).tap();
    const range = page.getByRole("dialog", { name: "Choose date range" });
    await range
      .getByRole("status")
      .getByText("Date range calendar opened.")
      .waitFor();
    await range.getByRole("button", { name: /June 10, 2026/u }).tap();
    await page.touchscreen.tap(12, 12);
    await range.waitFor({ state: "hidden" });
    await page.getByRole("button", { name: /^Stay:/u }).tap();
    assert.equal(await range.locator("[data-range-start]").count(), 0);
    await range
      .getByRole("status")
      .getByText("Date range calendar opened.")
      .waitFor();
    await range.getByRole("button", { name: /June 10, 2026/u }).tap();
    await range
      .getByRole("status")
      .getByText("Start date Wednesday, June 10, 2026. Select an end date.")
      .waitFor();
    await range.getByRole("button", { name: /June 13, 2026/u }).tap();
    await range.waitFor({ state: "hidden" });
    await page
      .getByRole("status")
      .getByText(
        "Selected range: Wednesday, June 10, 2026 to Saturday, June 13, 2026.",
      )
      .waitFor();

    const appointmentTrigger = page.getByRole("button", {
      name: "Appointment",
      exact: true,
    });
    const previousAppointment = await appointmentTrigger.textContent();
    await appointmentTrigger.tap();
    const appointment = page.getByRole("dialog", {
      name: "Appointment",
      exact: true,
    });
    await appointment.getByRole("button", { name: /June 15, 2026/u }).tap();
    await page.keyboard.press("Escape");
    await appointment.waitFor({ state: "hidden" });
    assert.equal(await appointmentTrigger.textContent(), previousAppointment);
    await appointmentTrigger.tap();
    assert.isNull(
      await appointment
        .getByRole("button", { name: /June 15, 2026/u })
        .getAttribute("data-selected"),
    );
    await appointment.getByRole("button", { name: /June 14, 2026/u }).tap();
    const time = appointment.getByRole("textbox", { name: "Appointment time" });
    await time.fill("10:25:30 AM");
    await time.press("Enter");
    await appointment.getByRole("button", { name: "Done", exact: true }).tap();
    await appointment.waitFor({ state: "hidden" });
    assert.equal(
      await page.locator('input[name="appointment"]').inputValue(),
      "2026-06-14T10:25:30",
    );

    await page
      .getByRole("button", { name: "Departure time", exact: true })
      .tap();
    const departure = page.getByRole("dialog", {
      name: "Departure time",
      exact: true,
    });
    const departureTime = departure.getByRole("textbox", {
      name: "Departure time",
    });
    await departureTime.fill("19:10");
    await page.keyboard.press("Escape");
    await departure.waitFor({ state: "hidden" });
    assert.equal(
      await page.locator('input[name="departure"]').inputValue(),
      "10:25:30",
    );
    await page
      .getByRole("button", { name: "Departure time", exact: true })
      .tap();
    await departureTime.fill("17:20");
    await departureTime.press("Enter");
    await departure.getByRole("button", { name: "Done", exact: true }).tap();
    await departure.waitFor({ state: "hidden" });
    assert.equal(
      await page.locator('input[name="departure"]').inputValue(),
      "17:20",
    );
  }, 45_000);
});
