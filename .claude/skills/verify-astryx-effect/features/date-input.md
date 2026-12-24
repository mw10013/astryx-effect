# DateInput

A date field you can type in, with a button that opens a calendar popover. Typing commits on Enter or blur, a day picked in the calendar closes the popover, and Escape closes it without picking.

## Sub-features

- `di-type`: Enter or blur commits a typed date. One `min`, `max` or `dateConstraints` refuses stays in the field, invalid. Text that isn't a date stays on Enter and reverts on blur.
- `di-keys`: Enter on the calendar button opens the grid on the selected day. The arrows, Home, End and PageDown move, Enter picks, and focus returns to the button.
- `di-dismiss`: Escape, the calendar button and an outside press each close the popover without picking.
- `di-min-invalid`: a date before `min` is refused, typed or in the grid. A typed one shows why until the next edit. Clearing the field shows the error, and a new date removes it.
- `di-weekdays`: the field refuses the days `dateConstraints` refuses, typed or in the grid. The grid keeps them focusable.

## How to get to it (user POV)

- `${URL}components/date-input`. Sources are in `site/showcase/date-input/examples/`. Both examples fix today at 2026-11-26, so the recipes don't depend on the date you run them.
  - "Controlled" (`DateInputTrip.ts`): `textbox "Departure"`, first `12/04/2026`, with the text `Leaves 2026-12-04`, `button "Open calendar"` and `button "Clear Departure"`. `min` is today.
  - "Sizes, months, status, loading and disabled" (`DateInputStates.ts`): `textbox "Meeting"` (empty, two months, weekdays only), `Saving` (loading) and `Locked` (disabled).
- The popover is `dialog "Choose date"`. Day buttons are named in full, such as `Friday, December 4, 2026`, with `, selected` after the picked one.
- The field shows the numeric date of `LOCALE` (`en`, `src/locale.ts`), as `MM/DD/YYYY` with zeros: `12/04/2026`. It also reads `12/1/2026` and ISO `2026-12-20`. It is one plain text input, with no segments to step through.
- Browser test: `test/date-input.test.ts`, page `test/date-input-client/index.html` (`?weekdays` for `dateConstraints`, `?group` for an `InputGroup`). It writes `date=<iso|none> below=<n>` to an `<output>`. The calendar itself is in `test/calendar.test.ts`.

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
  await focusOn("Friday, December 4, 2026, selected");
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

**Dismiss three ways.** Returns `["Escape: focus on Open calendar","button: focus on Open calendar","outside click: closed","Leaves 2026-12-04"]`. The last value shows that nothing was picked. Each opening focuses the selected day, not the December 5 that last had focus.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const toggle = page.getByRole("button", { name: "Open calendar", exact: true }).first();
  const dialog = page.getByRole("dialog", { name: "Choose date", exact: true });
  const focused = (label) => page.waitForFunction((l) => document.activeElement?.getAttribute("aria-label") === l, label, { timeout: 3000 });
  const out = [];
  await toggle.click();
  await focused("Friday, December 4, 2026, selected");
  await page.keyboard.press("ArrowRight");
  await focused("Saturday, December 5, 2026");
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  await focused("Open calendar");
  out.push("Escape: focus on Open calendar");
  await toggle.click();
  await focused("Friday, December 4, 2026, selected");
  await page.getByRole("button", { name: "Close calendar", exact: true }).click();
  await dialog.waitFor({ state: "hidden" });
  await focused("Open calendar");
  out.push("button: focus on Open calendar");
  await toggle.click();
  await focused("Friday, December 4, 2026, selected");
  await page.getByRole("heading", { name: "DateInput", exact: true }).click();
  await dialog.waitFor({ state: "hidden" });
  out.push("outside click: closed");
  out.push(await page.getByText(/^Leaves /).textContent());
  return out;
}'
```

**Page away, then reopen.** Returns `["Saturday, December 5, 2026","Saturday, December 5, 2026"]`: after paging to January by PageDown and by the button, the next opening focuses December 4, and ArrowRight moves on from it.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const toggle = page.getByRole("button", { name: "Open calendar", exact: true }).first();
  const dialog = page.getByRole("dialog", { name: "Choose date", exact: true });
  const focused = (label) => page.waitForFunction((l) => document.activeElement?.getAttribute("aria-label") === l, label, { timeout: 3000 });
  const out = [];
  for (const next of [() => page.keyboard.press("PageDown"), () => dialog.getByRole("button", { name: "Next month", exact: true }).click()]) {
    await toggle.click();
    await focused("Friday, December 4, 2026, selected");
    await next();
    await dialog.getByRole("grid", { name: "January 2027", exact: true }).waitFor();
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    await toggle.click();
    await focused("Friday, December 4, 2026, selected");
    await page.keyboard.press("ArrowRight");
    await focused("Saturday, December 5, 2026");
    out.push(await page.evaluate(() => document.activeElement.getAttribute("aria-label")));
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
  }
  return out;
}'
```

**Minimum date and the error.** Returns `["11/25/2026","true","Enter a date on or after 11/26/2026","Leaves 2026-12-04",true,true,"",true,"true","Choose a departure date","12/01/2026",null,0]`:

- a typed `11/25/2026` stays in the field on Enter, with `aria-invalid` and an alert, and changes no value,
- in the grid, November 25 and Previous month are disabled,
- after Clear, the field is empty and has focus, `aria-invalid` is `true` and the alert shows,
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
  await page.getByRole("alert").waitFor();
  out.push(await field.inputValue(), await field.getAttribute("aria-invalid"), await page.getByRole("alert").textContent());
  out.push(await page.getByText(/^Leaves /).textContent());
  await field.fill("11/27/2026");
  await page.keyboard.press("Enter");
  await page.getByText("Leaves 2026-11-27", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Open calendar", exact: true }).first().click();
  await focused("Friday, November 27, 2026, selected");
  await page.keyboard.press("ArrowUp");
  await focused("Thursday, November 26, 2026");
  out.push(await dialog.getByRole("button", { name: "Wednesday, November 25, 2026", exact: true }).isDisabled());
  out.push(await dialog.getByRole("button", { name: "Previous month", exact: true }).isDisabled());
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  await page.getByRole("button", { name: "Clear Departure", exact: true }).click();
  await page.getByText("No date yet", { exact: true }).waitFor();
  out.push(await field.inputValue(), await field.evaluate((el) => el === document.activeElement), await field.getAttribute("aria-invalid"), await page.getByRole("alert").textContent());
  await field.fill("12/1/2026");
  await page.keyboard.press("Enter");
  await page.getByText("Leaves 2026-12-01", { exact: true }).waitFor();
  out.push(await field.inputValue(), await field.getAttribute("aria-invalid"), await page.getByRole("alert").count());
  return out;
}'
```

**Weekdays only, two months.** Returns `["Thursday, November 26, 2026",2,"true","",true,"12/08/2026","12/12/2026","true","Enter an available date"]`: the day that gets focus, the grids shown, `aria-disabled` on Saturday, the field and popover after Enter on Saturday (nothing picked, still open), the field after a press on Tuesday, December 8, then the field, its `aria-invalid` and the alert after typing a Saturday, on Enter and Tab. The value stays December 8.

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
  out.push(await field.inputValue(), await field.getAttribute("aria-invalid"), await page.getByRole("alert").textContent());
  return out;
}'
```

- **Read the messages.** After the keyboard recipe, `list_entries` with `"filter":"messages"` and `"limit":100` shows `ClickedTrigger` on the instance whose path ends `DateInputTrip[]/AstryxDateInput[]/DatePicker[]`, then `RequestedOpenDateInput` on `AstryxDateInput[]`. Each move is a `PressedKey` on `DatePicker[]/DateField[]/Calendar[]`. PageDown also causes `RequestedMonthDateInput`. The pick is `ClickedDay` there, which causes `PickedCalendar`, `PickedDateInput`, `PickedDate` on `DateInputTrip[]` and `RequestedCloseDateInput`.
- **Read the key.** `get_entry` on the first `PressedKey` shows `{"_tag": "PressedKey", "move": "nextDay"}`, the source `keydown`, and the props `min` and `unavailable`. The message holds the move, not the key's name.
- **Read a typed date.** `UpdatedInput` and `PressedEnter` (or `BlurredInput`) on `DateField[]`, then `CommittedDateField` on `DatePicker[]` and `PickedDateInput` on `AstryxDateInput[]`. A refused date also logs `CommittedDateEntry` on `AstryxDateEntry[]` and `RefusedDateInput` on `AstryxDateInput[]`, which keeps its text in `refused` and emits nothing. Text that isn't a date stops at `PressedEnter`.
- **End state.** After the keyboard recipe, `get_state` on `AstryxDateInput[]` returns `{"open": false, "isOpening": false, "month": "2027-01-01T00:00:00.000Z", "refused": null}`, and on `DateInputTrip[]` it returns `{"date": "2027-01-12T00:00:00.000Z"}`.
- **Proof.** `$B screenshot --filename .verify/$RUN/date-input.png`, plus the `list_entries`, `get_entry` and `get_state` JSON.
- **Regression.** `vp test run test/date-input.test.ts test/calendar.test.ts`: 9 tests. Add the bug's journey as a new case before the fix.
- **Look.** `vp run parity --only DateInput`: 30 cases. `date-input-value`, `date-input-clear`, `date-input-clear-hover` and `date-input-clear-focus-visible` differ as expected, because the kit shows the numeric date where Astryx shows `June 18, 2025`.

## Gotchas

- The kit's `DatePicker` drops a typed date out of `min` and `max` without an event, and never checks `unavailable` for one. The port reads the input with a second `DateField`, in `DateEntry`, so a typed date logs `UpdatedInput` and `PressedEnter` twice.
- The error for a refused date shows on Enter or blur, and any edit removes it. Text that isn't a date still reverts on blur with no error.
- Every closed field has a button named `Open calendar`, and an open one is named `Close calendar`. Use `.first()` for Departure and `.nth(1)` for Meeting only while both are closed.
- With two months, the days beside a month repeat in both grids, and the copies are disabled. Scope a day to its grid, such as `grid "December 2026"`.
- While the popup is closed, the port gives the kit the month the next opening shows, not the Model's `month`. A month that changes as the popup opens logs `FocusedDay`, `BlurredDay`, then `SyncedMonth`, and leaves focus on the page's body, where arrows and Escape do nothing.
- Until a day takes focus, the port places the calendar's tab stop itself (`openingDay` in `src/Calendar.ts`), because the kit's `Calendar` keeps the day last focused within a month. The Model's `isOpening` is `true` for that time.
- A click or ArrowDown in the input doesn't open the popover. The port leaves that out on purpose.
- The behavior comes from the kit's `DatePicker`, `DateField` and `Calendar` (`node_modules/effect/src/ui/kit/`, whose JSDoc documents it). The port is `src/DateInput.ts`, and `src/Calendar.ts` turns `dateConstraints` into `unavailable`. Don't edit `node_modules`.
