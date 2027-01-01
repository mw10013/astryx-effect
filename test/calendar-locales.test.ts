import { assert, it } from "@effect/vitest";

import { clientPages } from "./browser.ts";

const newPage = clientPages("calendar-locales");

it("localizes a date field and follows Arabic calendar keyboard direction", async () => {
  const page = await newPage();
  await page.goto("/");
  const french = page.locator('[lang="fr-FR"][dir="ltr"]');
  const input = french.getByRole("textbox", { name: "Date de départ" });
  await input.waitFor();
  assert.match(await input.inputValue(), /^10\/0?8\/2026$/u);
  await french.getByRole("button", { name: "Ouvrir le calendrier" }).click();
  const picker = french.getByRole("dialog", { name: "Choisir une date" });
  await picker.getByRole("button", { name: "Mois suivant" }).waitFor();
  await picker.locator(":focus").waitFor();
  await page.keyboard.press("Escape");
  await picker.waitFor({ state: "hidden" });

  const arabic = page.locator('[lang="ar-SA"][dir="rtl"]');
  await arabic.getByRole("button", { name: "الشهر التالي" }).waitFor();
  const selected = arabic.locator("button[data-selected]");
  await selected.focus();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Enter");
  await selected.getByText("١١", { exact: true }).waitFor();
  await arabic
    .getByRole("button", { name: "وقت المغادرة" })
    .getByText("١٣:٣٠", { exact: true })
    .waitFor();
}, 60_000);

it("falls back to English formatting for an unsupported locale", async () => {
  const page = await newPage({ locale: "en-GB" });
  await page.goto("/?fallback");
  const input = page.getByRole("textbox", { name: "Departure" });
  await input.waitFor();
  assert.match(await input.inputValue(), /^0?8\/10\/2026$/u);
}, 60_000);

it("follows Persian months and constraints while committing UTC range dates", async () => {
  const page = await newPage();
  await page.goto("/?persian");
  const calendar = page.locator('[lang="fa-IR"][dir="rtl"]');
  const firstMonth = calendar.getByRole("grid", {
    name: /فروردین.*۱۴۰۵|۱۴۰۵.*فروردین/u,
  });
  await firstMonth.waitFor();
  const blocked = firstMonth.getByRole("button", { name: /فروردین ۱,/u });
  assert.isTrue(await blocked.isDisabled());
  assert.include(
    await firstMonth.getByRole("columnheader").first().getAttribute("abbr"),
    "شنبه",
  );
  const start = firstMonth.getByRole("button", { name: /فروردین ۳۱,/u });
  const status = calendar.locator('[role="status"]');
  await start.click();
  await status.getByText(/تاریخ شروع.*فروردین ۳۱/u).waitFor();
  await page.keyboard.press("Escape");
  await status
    .getByText("تاریخ شروع پاک شد. تاریخ شروع را انتخاب کنید.")
    .waitFor();
  await start.click();
  await calendar.getByRole("button", { name: "ماه بعد" }).click();
  const nextMonth = calendar.getByRole("grid", { name: /اردیبهشت/u });
  await nextMonth.getByRole("button", { name: /اردیبهشت ۲,/u }).click();
  await calendar
    .getByRole("status")
    .getByText(/بازهٔ انتخاب‌شده.*فروردین ۳۱.*اردیبهشت ۲/u)
    .waitFor();
  await calendar
    .locator("output")
    .getByText("2026-04-20 – 2026-04-22")
    .waitFor();
  await calendar.getByRole("button", { name: "ماه قبل" }).click();
  await start.click();
  await status.getByText(/تاریخ شروع.*فروردین ۳۱/u).waitFor();
  await calendar.getByRole("button", { name: "ماه بعد" }).click();
  await nextMonth.getByRole("button", { name: /اردیبهشت ۲,/u }).click();
  await status.getByText(/بازهٔ انتخاب‌شده.*فروردین ۳۱.*اردیبهشت ۲/u).waitFor();
}, 60_000);
