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
  await page.keyboard.press("Escape");
  await picker.waitFor({ state: "hidden" });

  const arabic = page.locator('[lang="ar-SA"][dir="rtl"]');
  await arabic.getByRole("button", { name: "الشهر التالي" }).waitFor();
  const selected = arabic.locator("button[data-selected]");
  await selected.focus();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Enter");
  await selected.getByText("١١", { exact: true }).waitFor();
}, 60_000);
