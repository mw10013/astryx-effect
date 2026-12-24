# DateRangeInput

A button that shows a date range and opens a popover with presets and a calendar. The first day pressed starts the range, the second ends it and closes the popover. The field can't be typed in.

## Sub-features

- `dri-pick`: two presses pick a range. The committed range stays until the second. Any length commits; the example's own check marks one outside 2 to 14 days invalid and shows its error.
- `dri-keys`: Enter opens the popover on the first preset, Tab reaches the grid, and the arrows and Enter pick both ends, in either order.
- `dri-dismiss`: Escape on a day first drops a started range, then closes the popover. An outside press closes it at once.
- `dri-presets`: a preset picks its range and closes the popover, and Clear empties the field.
- `dri-weekdays`: the calendar refuses the days `dateConstraints` refuses as either end. A preset is never checked against `min`, `max` or `dateConstraints`.
- `dri-touched`: moving focus into the popover doesn't mark the field touched. Leaving the field does (`data-touched` on the button).
- `dri-read-only`: a read-only field opens its calendar, but a day press picks nothing, its presets are disabled, and it has no clear button.

## How to get to it (user POV)

- `${URL}components/date-range-input`. Sources are in `site/showcase/date-range-input/examples/`. Both examples fix today at 2026-11-26, so the recipes don't depend on the date you run them.
  - "Controlled, with presets" (`DateRangeInputStay.ts`): `button "Stay: Dec 1 – Dec 5"`, with the text `2026-12-01 to 2026-12-05` and `button "Clear Stay"`. Days before today are disabled. The app's rule is 2 to 14 days, both ends counted. Presets: This weekend, Next week, Two weeks, A month (which breaks the rule).
  - "Sizes, one month, status, loading, read-only and disabled" (`DateRangeInputStates.ts`): `button "Sprint: Select date range"` (one month, weekdays only), `Saving` (loading), `Booked` (read-only) and `Locked` (disabled).
- The popover is `dialog "Choose date range"`. Day buttons are named in full, such as `Thursday, December 10, 2026`. `aria-selected` on a day's cell says it is in the committed range, and `data-range-start` and `data-range-end` on the button mark the ends of the range shown.
- The field shows `Dec 1 – Dec 5`, in `LOCALE` (`en`, `src/locale.ts`) and with an en dash. `formatRange` in `src/DateRangeInput.ts` adds the year unless both ends are in today's year. The button's name is the label, a colon and that text, so it changes with every pick.
- Browser test: `test/date-range-input.test.ts`, page `test/date-range-input-client/index.html` (`?weekdays` for `dateConstraints`, `?readonly`, `?zoned`). It writes `range=<start>..<end>` or `range=none` to an `<output>`. The calendar itself is in `test/calendar.test.ts`.

## Driving it with Playwright CLI and inspect

Preconditions:

- `$B open "${URL}components/date-range-input"`. Each recipe reloads the page itself.

**Pick a start, then an end.** Returns `["Stay: Dec 1 – Dec 5","2026-12-01 to 2026-12-05",true,"2026-12-01 to 2026-12-05","Stay: Dec 10 – Dec 16","2026-12-10 to 2026-12-16",1,7]`:

- the field and text at first, then the popover (still open) and the text (unchanged) after the start,
- the field and text after the end, then the count of range ends on December 16 and of selected days on the next open.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const field = page.getByRole("button", { name: /^Stay: / });
  const dialog = page.getByRole("dialog", { name: "Choose date range", exact: true });
  const shown = page.getByText(/^(2026-.* to |No dates yet)/);
  const december = dialog.getByRole("grid", { name: "December 2026", exact: true });
  const day = (name) => december.getByRole("button", { name, exact: true });
  const out = [await field.getAttribute("aria-label"), await shown.textContent()];
  await field.click();
  await day("Thursday, December 10, 2026").click();
  await december.locator("[data-range-start][aria-label=\"Thursday, December 10, 2026\"]").waitFor();
  out.push(await dialog.isVisible(), await shown.textContent());
  await day("Wednesday, December 16, 2026").click();
  await dialog.waitFor({ state: "hidden" });
  out.push(await field.getAttribute("aria-label"), await shown.textContent());
  await field.click();
  await dialog.waitFor();
  out.push(await december.locator("[data-range-end][aria-label=\"Wednesday, December 16, 2026\"]").count(), await december.getByRole("gridcell", { selected: true }).count());
  return out;
}'
```

**Break the app's rule.** Returns `["Stay: Dec 10 – Dec 24","true","Choose a stay of 2 to 14 days",null,0]`: a 15-day range commits, with `aria-invalid` and the error, then `aria-invalid` and the count of errors after "Next week" corrects it.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const field = page.getByRole("button", { name: /^Stay: / });
  const dialog = page.getByRole("dialog", { name: "Choose date range", exact: true });
  const error = page.getByRole("alert").filter({ hasText: "Choose a stay" });
  const day = (name) => dialog.getByRole("grid", { name: "December 2026", exact: true }).getByRole("button", { name, exact: true });
  await field.click();
  await day("Thursday, December 10, 2026").click();
  await day("Thursday, December 24, 2026").click();
  await dialog.waitFor({ state: "hidden" });
  const out = [await field.getAttribute("aria-label"), await field.getAttribute("aria-invalid"), await error.textContent()];
  await field.click();
  await dialog.getByRole("button", { name: "Next week", exact: true }).click();
  await dialog.waitFor({ state: "hidden" });
  out.push(await field.getAttribute("aria-invalid"), await error.count());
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
  await focused("Tuesday, December 1, 2026");
  await page.keyboard.press("ArrowDown");
  await focused("Tuesday, December 8, 2026");
  await page.keyboard.press("Enter");
  await focused("Tuesday, December 8, 2026");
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
  const start = (name) => dialog.locator(`[data-range-start][aria-label="${name}"]`).first();
  const out = [];
  await field.click();
  await day("Thursday, December 10, 2026").click();
  await start("Thursday, December 10, 2026").waitFor();
  await page.keyboard.press("Escape");
  await start("Tuesday, December 1, 2026").waitFor();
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

**Presets and Clear.** Returns `["Stay: Nov 30 – Dec 6","2026-11-30 to 2026-12-06","true","Stay: Select date range",0]`: "Next week" picks its range and is `aria-current` on the next open, and Clear empties the field and removes its own button.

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
  await preset("Next week").click();
  await dialog.waitFor({ state: "hidden" });
  const out = [await field.getAttribute("aria-label"), await shown.textContent()];
  await field.click();
  await dialog.waitFor();
  out.push(await preset("Next week").getAttribute("aria-current"));
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  await page.getByRole("button", { name: "Clear Stay", exact: true }).click();
  await page.getByText("No dates yet", { exact: true }).waitFor();
  out.push(await field.getAttribute("aria-label"), await page.getByRole("button", { name: "Clear Stay", exact: true }).count());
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
  await dialog.locator("[data-range-start][aria-label=\"Friday, November 27, 2026\"]").waitFor();
  await day("Monday, November 30, 2026").click();
  await dialog.waitFor({ state: "hidden" });
  await focused("Sprint: Nov 27 – Nov 30");
  out.push("Sprint: Nov 27 – Nov 30");
  return out;
}'
```

**Touched and read-only.** Returns `[false,true,0,"Booked: Nov 26 – Dec 2",true]`: `data-touched` on Stay with the popover open, then after an outside press, then for Booked the clear buttons, and the field and popover after two day presses.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const field = page.getByRole("button", { name: /^Stay: / });
  const booked = page.getByRole("button", { name: /^Booked: / });
  const dialog = page.getByRole("dialog", { name: "Choose date range", exact: true });
  const day = (name) => dialog.getByRole("grid", { name: "November 2026", exact: true }).getByRole("button", { name, exact: true });
  const touched = () => field.evaluate((el) => el.hasAttribute("data-touched"));
  const inDialog = () => page.waitForFunction(() => document.activeElement?.closest("[role=dialog]"));
  const out = [];
  await field.click();
  await inDialog();
  out.push(await touched());
  await page.getByRole("heading", { name: "DateRangeInput", exact: true }).click();
  await dialog.waitFor({ state: "hidden" });
  out.push(await touched());
  out.push(await page.getByRole("button", { name: "Clear Booked", exact: true }).count());
  await booked.click();
  await inDialog();
  await day("Friday, November 27, 2026").click();
  await day("Saturday, November 28, 2026").click();
  out.push(await booked.getAttribute("aria-label"), await dialog.isVisible());
  return out;
}'
```

- **Read the messages.** After the pick recipe, `list_entries` with `"filter":"messages"` and `"limit":100` shows `RequestedOpenDateRangeInput` on the instance whose path ends `DateRangeInputStay[]/AstryxDateRangeInput[]`. The calendar is under it, at `Popover[]/Dialog[]/RangeCalendar[]/Calendar[]`. The start is `ClickedDay` there and `PickedDay` on `RangeCalendar[]`. The end adds `PickedDateRangeInput` and `PickedRange` on `DateRangeInputStay[]`.
- **End state.** `get_state` on `DateRangeInputStay[]` returns `{"range": {"start": "2026-12-10T00:00:00.000Z", "end": "2026-12-16T00:00:00.000Z"}}`. The recipe leaves the popover open, so `AstryxDateRangeInput[]` returns `{"open": true, "month": "2026-12-01T00:00:00.000Z"}`. `RangeCalendar[]` returns `{"draft": null}`, and its draft holds the start day while a pick is under way.
- **Proof.** `$B screenshot --filename .verify/$RUN/date-range-input.png`, plus the `list_entries`, `get_entry` and `get_state` JSON.
- **Regression.** `vp test run test/date-range-input.test.ts test/calendar.test.ts`: 7 tests. Add the bug's journey as a new case before the fix.
- **Look.** `vp run parity --only DateRangeInput`: 28 cases, all matching.

## Gotchas

- Pressing the start day a second time picks that one day, as the kit documents. The app's rule then shows its error.
- Observed gap: Clear pressed by keyboard drops focus to `body`, because the button unmounts. Astryx's `handleClear` moves focus to the field's button.
- Match the field with `/^Stay: /`, since its name holds the range. The name uses an en dash, not a hyphen.
- While a range is started, `data-range-start` and `data-range-end` mark the preview, from the start to the day last hovered or focused. `aria-selected` stays on the committed range.
- With two months, the days beside a month repeat in both grids, and the copies are disabled. Scope a day to its grid, such as `grid "December 2026"`.
- Pointer or keyboard, the popover opens with focus on the first preset, not on the calendar.
- The behavior comes from the kit's `Popover` and `RangeCalendar` (`node_modules/effect/src/ui/kit/`, whose JSDoc documents it). The port is `src/DateRangeInput.ts`, and `src/Calendar.ts` turns `dateConstraints` into `unavailable`. Don't edit `node_modules`.
