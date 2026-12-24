# DateRangeInput

A button that shows a date range and opens a popover with presets and a calendar. The first day pressed starts the range, the second ends it and closes the popover. The field can't be typed in.

## Sub-features

- `dri-pick`: two presses pick a range. The committed range stays until the second, and days outside the allowed span are refused.
- `dri-keys`: Enter opens the popover on the first preset, Tab reaches the grid, and the arrows and Enter pick both ends, in either order.
- `dri-dismiss`: Escape on a day first drops a started range, then closes the popover. An outside press closes it at once.
- `dri-presets`: a preset picks its range and closes the popover, a preset that breaks the limits does nothing, and Clear empties the field.
- `dri-span`: a second press on the start clears it when `minRangeSpan` is over 1, and otherwise ends a one-day range.
- `dri-weekdays`: the calendar refuses the days `dateConstraints` refuses as either end.

## How to get to it (user POV)

- `${URL}components/date-range-input`. Sources are in `site/showcase/date-range-input/examples/`. Both examples fix today at 2026-11-26, so the recipes don't depend on the date you run them.
  - "Controlled, with presets" (`DateRangeInputStay.ts`): `button "Stay: Dec 1 – Dec 5"`, with the text `2026-12-01 to 2026-12-05` and `button "Clear Stay"`. A range spans 2 to 14 days, both ends counted, from today on. Presets: This weekend, Next week, Two weeks, A month (refused).
  - "Sizes, one month, status, loading and disabled" (`DateRangeInputStates.ts`): `button "Sprint: Select date range"` (one month, weekdays only), `Saving` (loading) and `Locked` (disabled).
- The popover is `dialog "Choose date range"`. Day buttons are named in full, with `, range start`, `, in range` or `, range end` after the days of the range.
- The field shows `Dec 1 – Dec 5`, in `LOCALE` (`en`, `src/locale.ts`) and with an en dash. `formatRange` in `src/DateRangeInput.ts` adds the year unless both ends are in today's year. The button's name is the label, a colon and that text, so it changes with every pick.
- Browser test: `test/date-range-input.test.ts`, page `test/date-range-input-client/index.html` (`?weekdays` for `dateConstraints`, `?minspan` for a two-day `minRangeSpan`). It writes `range=<start>..<end>` or `range=none`, then `below=<n>`, to an `<output>`. The calendar itself is in `test/calendar.test.ts`. `test/date-fields.test.ts`, page `test/date-fields-client/index.html` (`?field=date|date-time|date-range|calendar`, `&place=form|novalidate|dialog`), covers the date fields in a form and a dialog. It writes `value=<date> submits=[posts=<start> holds=<date>; …]` to an `<output>`.

## Driving it with Playwright CLI and inspect

Preconditions:

- `$B open "${URL}components/date-range-input"`. Each recipe reloads the page itself.

**Pick a start, then an end.** Returns `["Stay: Dec 1 – Dec 5","2026-12-01 to 2026-12-05",true,"2026-12-01 to 2026-12-05",null,null,"true",true,"Stay: Dec 10 – Dec 16","2026-12-10 to 2026-12-16",1,5]`:

- the field and text at first, then the popover (still open) and the text (unchanged) after the start,
- `aria-disabled` on December 10, 23 and 24: a 14-day range is allowed and a 15-day one is refused,
- the popover still open after a press on December 24,
- the field and text after the end, then the counts of `range end` on December 16 and of `in range` days on the next open.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const field = page.getByRole("button", { name: /^Stay: / });
  const dialog = page.getByRole("dialog", { name: "Choose date range", exact: true });
  const shown = page.getByText(/^(2026-.* to |No dates yet)/);
  const day = (name) => dialog.getByRole("grid", { name: "December 2026", exact: true }).getByRole("button", { name, exact: true });
  const out = [await field.getAttribute("aria-label"), await shown.textContent()];
  await field.click();
  await day("Thursday, December 10, 2026").click();
  await day("Thursday, December 10, 2026, range start").waitFor();
  out.push(await dialog.isVisible(), await shown.textContent());
  for (const name of ["Thursday, December 10, 2026, range start", "Wednesday, December 23, 2026", "Thursday, December 24, 2026"]) out.push(await day(name).getAttribute("aria-disabled"));
  await day("Thursday, December 24, 2026").click({ force: true });
  out.push(await dialog.isVisible());
  await day("Wednesday, December 16, 2026").click();
  await dialog.waitFor({ state: "hidden" });
  out.push(await field.getAttribute("aria-label"), await shown.textContent());
  await field.click();
  await dialog.waitFor();
  out.push(await day("Wednesday, December 16, 2026, range end").count(), await day(/, in range$/).count());
  return out;
}'
```

**Press the start twice.** Returns `[true,"2026-12-01 to 2026-12-05",0,"2026-12-01 to 2026-12-05","Tuesday, December 1, 2026, range start"]`: the popover still open, the text unchanged, no start left on December 10, and the text after Escape. The last is the calendar's tab stop on the next open, which is the range's start and not December 10.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const field = page.getByRole("button", { name: /^Stay: / });
  const dialog = page.getByRole("dialog", { name: "Choose date range", exact: true });
  const shown = page.getByText(/^(2026-.* to |No dates yet)/);
  const day = (name) => dialog.getByRole("grid", { name: "December 2026", exact: true }).getByRole("button", { name, exact: true });
  await field.click();
  await day("Thursday, December 10, 2026").click();
  await day("Thursday, December 10, 2026, range start").click();
  await day("Tuesday, December 1, 2026, range start").waitFor();
  const out = [await dialog.isVisible(), await shown.textContent(), await day("Thursday, December 10, 2026, range start").count()];
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  out.push(await shown.textContent());
  await field.click();
  await dialog.waitFor();
  out.push(await dialog.locator("[role=grid] [tabindex=\"0\"]").getAttribute("aria-label"));
  return out;
}'
```

**Pick by keyboard, the later day first.** Returns `["Dec 1 – Dec 8","2026-12-01 to 2026-12-08"]`. Six Tabs pass the other three presets and the month buttons to the range's first day. Focus returns to the field.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const field = page.getByRole("button", { name: /^Stay: / });
  const dialog = page.getByRole("dialog", { name: "Choose date range", exact: true });
  const shown = page.getByText(/^(2026-.* to |No dates yet)/);
  const focused = (label) => page.waitForFunction((l) => (document.activeElement?.getAttribute("aria-label") ?? document.activeElement?.textContent) === l, label, { timeout: 3000 });
  await field.focus();
  await page.keyboard.press("Enter");
  await focused("This weekend");
  for (let i = 0; i < 6; i++) await page.keyboard.press("Tab");
  await focused("Tuesday, December 1, 2026, range start");
  await page.keyboard.press("ArrowDown");
  await focused("Tuesday, December 8, 2026");
  await page.keyboard.press("Enter");
  await focused("Tuesday, December 8, 2026, range start");
  await page.keyboard.press("ArrowUp");
  await focused("Tuesday, December 1, 2026");
  await page.keyboard.press("Enter");
  await dialog.waitFor({ state: "hidden" });
  await focused("Stay: Dec 1 – Dec 8");
  return [await field.textContent(), await shown.textContent()];
}'
```

**Dismiss.** Returns `[true,"Escape: closed, focus on the field","outside click: closed","2026-12-01 to 2026-12-05"]`: the popover is still open after the first Escape, which drops the started range, and nothing was picked.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const field = page.getByRole("button", { name: /^Stay: / });
  const dialog = page.getByRole("dialog", { name: "Choose date range", exact: true });
  const shown = page.getByText(/^(2026-.* to |No dates yet)/);
  const focused = (label) => page.waitForFunction((l) => (document.activeElement?.getAttribute("aria-label") ?? document.activeElement?.textContent) === l, label, { timeout: 3000 });
  const day = (name) => dialog.getByRole("grid", { name: "December 2026", exact: true }).getByRole("button", { name, exact: true });
  const out = [];
  await field.click();
  await day("Thursday, December 10, 2026").click();
  await day("Thursday, December 10, 2026, range start").waitFor();
  await page.keyboard.press("Escape");
  await day("Tuesday, December 1, 2026, range start").waitFor();
  out.push(await dialog.isVisible());
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  await focused("Stay: Dec 1 – Dec 5");
  out.push("Escape: closed, focus on the field");
  await field.click();
  await focused("This weekend");
  await day("Thursday, December 10, 2026").click();
  await page.getByRole("heading", { name: "DateRangeInput", exact: true }).click();
  await dialog.waitFor({ state: "hidden" });
  out.push("outside click: closed", await shown.textContent());
  return out;
}'
```

**Page to the last month allowed.** Returns `["Previous month","true","closed"]`: the focused control once the button reaches the month that holds `min`, its `aria-disabled`, and the popover after Escape.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const dialog = page.getByRole("dialog", { name: "Choose date range", exact: true });
  const previous = dialog.getByRole("button", { name: "Previous month", exact: true });
  await page.getByRole("button", { name: /^Stay: / }).first().click();
  await page.waitForFunction(() => document.activeElement?.closest("[role=dialog]"));
  await previous.click();
  await dialog.getByRole("grid", { name: "November 2026", exact: true }).waitFor();
  await page.waitForTimeout(300);
  const out = await page.evaluate(() => [document.activeElement.getAttribute("aria-label") ?? document.activeElement.tagName, document.activeElement.getAttribute("aria-disabled")]);
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  return [...out, "closed"];
}'
```

**Presets and Clear.** Returns `["true",true,"2026-12-01 to 2026-12-05","Stay: Nov 30 – Dec 6","2026-11-30 to 2026-12-06","true","Stay: Select date range",0,true]`: "A month" is disabled and a press on it changes nothing, "Next week" picks its range and is `aria-current` on the next open, and Clear, pressed by keyboard, empties the field, removes its own button and moves focus to the field.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const field = page.getByRole("button", { name: /^Stay: / });
  const dialog = page.getByRole("dialog", { name: "Choose date range", exact: true });
  const shown = page.getByText(/^(2026-.* to |No dates yet)/);
  const focused = (label) => page.waitForFunction((l) => (document.activeElement?.getAttribute("aria-label") ?? document.activeElement?.textContent) === l, label, { timeout: 3000 });
  const preset = (name) => dialog.getByRole("group", { name: "Preset date ranges", exact: true }).getByRole("button", { name, exact: true });
  await field.click();
  await focused("This weekend");
  const out = [await preset("A month").getAttribute("aria-disabled")];
  await preset("A month").click({ force: true });
  out.push(await dialog.isVisible(), await shown.textContent());
  await preset("Next week").click();
  await dialog.waitFor({ state: "hidden" });
  out.push(await field.getAttribute("aria-label"), await shown.textContent());
  await field.click();
  await dialog.waitFor();
  out.push(await preset("Next week").getAttribute("aria-current"));
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  await page.getByRole("button", { name: "Clear Stay", exact: true }).press("Enter");
  await page.getByText("No dates yet", { exact: true }).waitFor();
  out.push(await field.getAttribute("aria-label"), await page.getByRole("button", { name: "Clear Stay", exact: true }).count(), await field.evaluate((el) => el === document.activeElement));
  return out;
}'
```

**Weekdays only, one month.** Returns `[1,"true","Sprint: Nov 27 – Nov 30"]`: the grids shown, `aria-disabled` on Saturday, November 28, and the picked range. The press on Saturday starts nothing. The range itself may span a weekend.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const dialog = page.getByRole("dialog", { name: "Choose date range", exact: true });
  const focused = (label) => page.waitForFunction((l) => (document.activeElement?.getAttribute("aria-label") ?? document.activeElement?.textContent) === l, label, { timeout: 3000 });
  const day = (name) => dialog.getByRole("button", { name, exact: true });
  await page.getByRole("button", { name: "Sprint: Select date range", exact: true }).focus();
  await page.keyboard.press("Enter");
  await dialog.waitFor();
  const out = [await dialog.getByRole("grid").count(), await day("Saturday, November 28, 2026").getAttribute("aria-disabled")];
  await day("Saturday, November 28, 2026").click({ force: true });
  await day("Friday, November 27, 2026").click();
  await day("Friday, November 27, 2026, range start").waitFor();
  await day("Monday, November 30, 2026").click();
  await dialog.waitFor({ state: "hidden" });
  await focused("Sprint: Nov 27 – Nov 30");
  out.push("Sprint: Nov 27 – Nov 30");
  return out;
}'
```

- **Read the messages.** After the pick recipe, `list_entries` with `"filter":"messages"` and `"limit":100` shows `RequestedOpenDateRangeInput` on the instance whose path ends `DateRangeInputStay[]/AstryxDateRangeInput[]`. The calendar is under it, at `Popover[]/Dialog[]/AstryxRangeCalendar[]/RangeCalendar[]/Calendar[]`. The start is `ClickedDay` there, `PickedDay` on `RangeCalendar[]` and `ChangedAnchorHeldRange` on `AstryxRangeCalendar[]`. The refused press logs `ClickedDay` with no `PickedDay`. The end adds `PickedHeldRange`, `PickedDateRangeInput` and `PickedRange` on `DateRangeInputStay[]`.
- **End state.** `get_state` on `DateRangeInputStay[]` returns `{"range": {"start": "2026-12-10T00:00:00.000Z", "end": "2026-12-16T00:00:00.000Z"}}`. The recipe leaves the popover open, so `AstryxDateRangeInput[]` returns `{"open": true, "isOpening": true, "month": "2026-12-01T00:00:00.000Z"}`, where `isOpening` turns `false` once a day takes focus. `AstryxRangeCalendar[]` returns `{"anchor": null}`, and its anchor is the start day while a pick is under way.
- **Proof.** `$B screenshot --filename .verify/$RUN/date-range-input.png`, plus the `list_entries`, `get_entry` and `get_state` JSON.
- **Regression.** `vp test run test/date-range-input.test.ts test/date-fields.test.ts test/calendar.test.ts`: 20 tests. Add the bug's journey as a new case before the fix.
- **Look.** `vp run parity --only DateRangeInput`: 29 cases, all matching.

## Gotchas

- An outside press closes the popover but keeps a started range: the next open still shows its start, where Astryx drops it. Escape on a day drops it.
- Clear moves focus to the field's button however it is pressed. Astryx moves it only for a keyboard press, because a pointer press there never focuses its clear button. Here it does.
- Match the field with `/^Stay: /`, since its name holds the range. The name uses an en dash, not a hyphen.
- While a range is started, the committed range leaves the day labels. Only the start is labelled `, range start`, and a day under the pointer or focus adds no text to its name.
- With two months, the days beside a month repeat in both grids, and the copies are disabled. Scope a day to its grid, such as `grid "December 2026"`.
- Pointer or keyboard, the popover opens with focus on the first preset, not on the calendar.
- The behavior comes from the kit's `Popover` and `RangeCalendar` (`node_modules/effect/src/ui/kit/`, whose JSDoc documents it). The port is `src/DateRangeInput.ts`, and `src/Calendar.ts` turns the spans and `dateConstraints` into `unavailable`. Don't edit `node_modules`.
