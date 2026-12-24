# DateInput

A date field you can type in, with a button that opens a calendar popover. Typing commits on Enter or blur, a day picked in the calendar closes the popover, and Escape closes it without picking.

## Sub-features

- `di-type`: Enter or blur commits a typed date. Text that isn't a date stays on Enter and reverts on blur.
- `di-keys`: Enter on the calendar button opens the grid on the selected day. The arrows, Home, End and PageDown move, Enter picks, and focus returns to the button.
- `di-dismiss`: Escape, the calendar button and an outside press each close the popover without picking.
- `di-min-invalid`: a date before `min` is refused, typed or in the grid. Clearing the field shows the error, and a new date removes it.
- `di-weekdays`: the calendar refuses the days `dateConstraints` refuses, but keeps them focusable.
- `di-touched`: moving focus from the input to the button or the calendar doesn't mark the field touched. Leaving the field does (`data-touched` on the input).
- `di-read-only`: a read-only field opens its calendar, but neither typing nor a day press changes it, and it has no clear button.

## How to get to it (user POV)

- `${URL}components/date-input`. Sources are in `site/showcase/date-input/examples/`. Both examples fix today at 2026-11-26, so the recipes don't depend on the date you run them.
  - "Controlled" (`DateInputTrip.ts`): `textbox "Departure"`, first `12/04/2026`, with the text `Leaves 2026-12-04`, `button "Open calendar"` and `button "Clear Departure"`. `min` is today.
  - "Sizes, months, status, loading, read-only and disabled" (`DateInputStates.ts`): `textbox "Meeting"` (empty, two months, weekdays only), `Saving` (loading), `Booked` (read-only) and `Locked` (disabled).
- The popover is `dialog "Choose date"`. Day buttons are named in full, such as `Friday, December 4, 2026`, and the picked one's cell has `aria-selected`.
- The field shows the numeric date of `LOCALE` (`en`, `src/locale.ts`), as `MM/DD/YYYY` with zeros: `12/04/2026`. It also reads `12/1/2026` and ISO `2026-12-20`. It is one plain text input, with no segments to step through.
- Browser test: `test/date-input.test.ts`, page `test/date-input-client/index.html` (`?weekdays` for `dateConstraints`, `?readonly`). It writes `date=<iso|none>` to an `<output>`. The calendar itself is in `test/calendar.test.ts`.

## Driving it with Playwright CLI and inspect

Preconditions:

- `$B open "${URL}components/date-input"`. Each recipe reloads the page itself.

**Type a date.** Returns `["12/04/2026","12/15/2026","12/20/2026","soon","12/20/2026"]`: the first value, a date committed by Enter, an ISO date committed by Tab, then `soon` after Enter and after Tab.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const field = page.getByRole("textbox", { name: "Departure", exact: true });
  const says = (text) => page.getByText(text, { exact: true }).waitFor({ timeout: 3000 });
  await says("Leaves 2026-12-04");
  const out = [await field.inputValue()];
  await field.fill("12/15/2026");
  await page.keyboard.press("Enter");
  await says("Leaves 2026-12-15");
  out.push(await field.inputValue());
  await field.fill("2026-12-20");
  await page.keyboard.press("Tab");
  await says("Leaves 2026-12-20");
  out.push(await field.inputValue());
  await field.fill("soon");
  await page.keyboard.press("Enter");
  out.push(await field.inputValue());
  await page.keyboard.press("Tab");
  await page.waitForFunction((el) => el.value !== "soon", await field.elementHandle());
  out.push(await field.inputValue());
  return out;
}'
```

**Pick by keyboard.** Returns `["01/12/2027","Leaves 2027-01-12","Open calendar"]`: the field, the page's text, and the focused control. PageDown from December 12 shows January. The recipe times out at the first key that lands on the wrong day.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const toggle = page.getByRole("button", { name: "Open calendar", exact: true }).first();
  const dialog = page.getByRole("dialog", { name: "Choose date", exact: true });
  const focusOn = (label) => page.waitForFunction((l) => document.activeElement?.getAttribute("aria-label") === l, label, { timeout: 3000 });
  await page.getByText("Leaves 2026-12-04", { exact: true }).waitFor();
  await toggle.focus();
  await page.keyboard.press("Enter");
  await dialog.waitFor();
  await focusOn("Friday, December 4, 2026");
  await page.keyboard.press("ArrowRight");
  await focusOn("Saturday, December 5, 2026");
  await page.keyboard.press("ArrowDown");
  await focusOn("Saturday, December 12, 2026");
  await page.keyboard.press("Home");
  await focusOn("Sunday, December 6, 2026");
  await page.keyboard.press("End");
  await focusOn("Saturday, December 12, 2026");
  await page.keyboard.press("PageDown");
  await focusOn("Tuesday, January 12, 2027");
  await page.keyboard.press("Enter");
  await dialog.waitFor({ state: "hidden" });
  await focusOn("Open calendar");
  return [await page.getByRole("textbox", { name: "Departure", exact: true }).inputValue(), await page.getByText(/^Leaves /).textContent(), await page.evaluate(() => document.activeElement.getAttribute("aria-label"))];
}'
```

**Dismiss three ways.** Returns `["Escape: focus on Open calendar","button: focus on Open calendar","outside click: closed","Leaves 2026-12-04"]`. The last value shows that nothing was picked.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const toggle = page.getByRole("button", { name: "Open calendar", exact: true }).first();
  const dialog = page.getByRole("dialog", { name: "Choose date", exact: true });
  const focused = (label) => page.waitForFunction((l) => document.activeElement?.getAttribute("aria-label") === l, label, { timeout: 3000 });
  const out = [];
  await toggle.click();
  await focused("Friday, December 4, 2026");
  await page.keyboard.press("ArrowRight");
  await focused("Saturday, December 5, 2026");
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  await focused("Open calendar");
  out.push("Escape: focus on Open calendar");
  await toggle.click();
  await focused("Saturday, December 5, 2026");
  await page.getByRole("button", { name: "Close calendar", exact: true }).click();
  await dialog.waitFor({ state: "hidden" });
  await focused("Open calendar");
  out.push("button: focus on Open calendar");
  await toggle.click();
  await focused("Saturday, December 5, 2026");
  await page.getByRole("heading", { name: "DateInput", exact: true }).click();
  await dialog.waitFor({ state: "hidden" });
  out.push("outside click: closed");
  out.push(await page.getByText(/^Leaves /).textContent());
  return out;
}'
```

**Minimum date and the error.** Returns `["Leaves 2026-12-04",true,true,"","true","Choose a departure date","12/01/2026",null,0]`:

- a typed `11/25/2026` changes nothing, and the field goes back to `12/04/2026` on Enter,
- in the grid, November 25 and Previous month are disabled,
- after Clear, the field is empty, `aria-invalid` is `true` and the alert shows,
- after a new date, the field shows it, and `aria-invalid` and the alert are gone.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const field = page.getByRole("textbox", { name: "Departure", exact: true });
  const dialog = page.getByRole("dialog", { name: "Choose date", exact: true });
  const focused = (label) => page.waitForFunction((l) => document.activeElement?.getAttribute("aria-label") === l, label, { timeout: 3000 });
  const out = [];
  await field.fill("11/25/2026");
  await page.keyboard.press("Enter");
  await page.waitForFunction((el) => el.value === "12/04/2026", await field.elementHandle());
  out.push(await page.getByText(/^Leaves /).textContent());
  await field.fill("11/27/2026");
  await page.keyboard.press("Enter");
  await page.getByText("Leaves 2026-11-27", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Open calendar", exact: true }).first().click();
  await focused("Friday, November 27, 2026");
  await page.keyboard.press("ArrowUp");
  await focused("Thursday, November 26, 2026");
  out.push(await dialog.getByRole("button", { name: "Wednesday, November 25, 2026", exact: true }).isDisabled());
  out.push(await dialog.getByRole("button", { name: "Previous month", exact: true }).isDisabled());
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  await page.getByRole("button", { name: "Clear Departure", exact: true }).click();
  await page.getByText("No date yet", { exact: true }).waitFor();
  out.push(await field.inputValue(), await field.getAttribute("aria-invalid"), await page.getByRole("alert").textContent());
  await field.fill("12/1/2026");
  await page.keyboard.press("Enter");
  await page.getByText("Leaves 2026-12-01", { exact: true }).waitFor();
  out.push(await field.inputValue(), await field.getAttribute("aria-invalid"), await page.getByRole("alert").count());
  return out;
}'
```

**Weekdays only, two months.** Returns `["Thursday, November 26, 2026",2,"true","",true,"12/08/2026","12/12/2026"]`: the day that gets focus, the grids shown, `aria-disabled` on Saturday, the field and popover after Enter on Saturday (nothing picked, still open), the field after a press on Tuesday, December 8, and the field after typing a Saturday. For the last value, see Gotchas.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const field = page.getByRole("textbox", { name: "Meeting", exact: true });
  const dialog = page.getByRole("dialog", { name: "Choose date", exact: true });
  const focused = (label) => page.waitForFunction((l) => document.activeElement?.getAttribute("aria-label") === l, label, { timeout: 3000 });
  const out = [];
  await page.getByRole("button", { name: "Open calendar", exact: true }).nth(1).focus();
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => document.activeElement?.closest("[role=grid]"));
  out.push(await page.evaluate(() => document.activeElement.getAttribute("aria-label")));
  out.push(await dialog.getByRole("grid").count());
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await focused("Saturday, November 28, 2026");
  out.push(await page.evaluate(() => document.activeElement.getAttribute("aria-disabled")));
  await page.keyboard.press("Enter");
  out.push(await field.inputValue(), await dialog.isVisible());
  await dialog.getByRole("grid", { name: "December 2026", exact: true }).getByRole("button", { name: "Tuesday, December 8, 2026", exact: true }).click();
  await dialog.waitFor({ state: "hidden" });
  out.push(await field.inputValue());
  await field.fill("12/12/2026");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  out.push(await field.inputValue());
  return out;
}'
```

**Touched and read-only.** Returns `[false,true,0,"11/26/2026",true]`: `data-touched` on Departure with the calendar open, then after an outside press, then for Booked the clear buttons, and the field and popover after a press on November 27.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const field = page.getByRole("textbox", { name: "Departure", exact: true });
  const booked = page.getByRole("textbox", { name: "Booked", exact: true });
  const dialog = page.getByRole("dialog", { name: "Choose date", exact: true });
  const toggle = (nth) => page.getByRole("button", { name: "Open calendar", exact: true }).nth(nth);
  const touched = () => field.evaluate((el) => el.hasAttribute("data-touched"));
  const inGrid = () => page.waitForFunction(() => document.activeElement?.closest("[role=grid]"));
  const out = [];
  await field.click();
  await toggle(0).click();
  await inGrid();
  out.push(await touched());
  await page.getByRole("heading", { name: "DateInput", exact: true }).click();
  await dialog.waitFor({ state: "hidden" });
  out.push(await touched());
  out.push(await page.getByRole("button", { name: "Clear Booked", exact: true }).count());
  await toggle(3).click();
  await inGrid();
  await dialog.getByRole("button", { name: "Friday, November 27, 2026", exact: true }).click();
  out.push(await booked.inputValue(), await dialog.isVisible());
  return out;
}'
```

- **Read the messages.** After the keyboard recipe, `list_entries` with `"filter":"messages"` and `"limit":100` shows `ClickedTrigger` on the instance whose path ends `DateInputTrip[]/AstryxDateInput[]/DatePicker[]`, then `RequestedOpenDateInput` on `AstryxDateInput[]`. Each move is a `PressedKey` on `DatePicker[]/DateField[]/Calendar[]`. PageDown also causes `RequestedMonthDateInput`. The pick is `ClickedDay` there, which causes `PickedCalendar`, `PickedDateInput`, `PickedDate` on `DateInputTrip[]` and `RequestedCloseDateInput`.
- **Read the key.** `get_entry` on the first `PressedKey` shows `{"_tag": "PressedKey", "move": "nextDay"}`, the source `keydown`, and the props `min` and `unavailable`. The message holds the move, not the key's name.
- **Read a typed date.** `UpdatedInput` and `PressedEnter` (or `BlurredInput`) on `DateField[]`, then `CommittedDateField` on `DatePicker[]` and `PickedDateInput` on `AstryxDateInput[]`. A date before `min` stops at `CommittedDateField`. Text that isn't a date stops at `PressedEnter`.
- **End state.** After the keyboard recipe, `get_state` on `AstryxDateInput[]` returns `{"open": false, "month": "2027-01-01T00:00:00.000Z"}`, and on `DateInputTrip[]` it returns `{"date": "2027-01-12T00:00:00.000Z"}`.
- **Proof.** `$B screenshot --filename .verify/$RUN/date-input.png`, plus the `list_entries`, `get_entry` and `get_state` JSON.
- **Regression.** `vp test run test/date-input.test.ts test/calendar.test.ts`: 7 tests. Add the bug's journey as a new case before the fix.
- **Look.** `vp run parity --only DateInput`: 31 cases. `date-input-value`, `date-input-clear`, `date-input-clear-hover` and `date-input-clear-focus-visible` differ as expected, because the kit shows the numeric date where Astryx shows `June 18, 2025`.

## Gotchas

- `dateConstraints` doesn't apply to typed dates. "Meeting" accepts `12/12/2026`, a Saturday, and shows no error. The kit documents that `unavailable` applies only to the calendar grid (`DatePicker.ts`), so the app checks a typed date and sets `props.invalid` and `error`.
- Observed gap: Clear drops focus to `body`, because the button unmounts. Astryx's `handleClear` moves focus to the input.
- Every closed field has a button named `Open calendar`, and an open one is named `Close calendar`. Use `.first()` for Departure and `.nth(1)` for Meeting only while both are closed.
- With two months, the days beside a month repeat in both grids, and the copies are disabled. Scope a day to its grid, such as `grid "December 2026"`.
- After a dismiss in the selected day's month, the calendar reopens on the day that last had focus, not on the selected day. After browsing to another month, it reopens on the selected day.
- A click or ArrowDown in the input doesn't open the popover. The port leaves that out on purpose.
- The behavior comes from the kit's `DatePicker`, `DateField` and `Calendar` (`node_modules/effect/src/ui/kit/`, whose JSDoc documents it). The port is `src/DateInput.ts`, and `src/Calendar.ts` turns `dateConstraints` into `unavailable`. Don't edit `node_modules`.
