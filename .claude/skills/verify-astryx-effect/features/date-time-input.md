# DateTimeInput

A date box with a calendar popover and a time box, side by side under one label. The field hands over a day (`Picked`) and a time (`Committed`), each a value or null, and the app joins them. The behavior is the kit's `DatePicker` and `TimeField`; the port adds the look, a clear button, and whether the calendar shows and its month.

## Sub-features

- `dti-pick`: from the keyboard, the calendar opens on the selected day, the arrows move, Enter picks, the time stays, and focus returns to the calendar button.
- `dti-dismiss`: Escape, the calendar button and an outside press each close the calendar and change nothing.
- `dti-type`: a typed day or time reaches the app on Enter or blur, with or without the other half. Text that isn't one stays on Enter and reverts on blur.
- `dti-rule`: the field commits any valid time, and `min` and `max` bound only the days. The example's own check marks a time outside 8 AM to 6 PM invalid and shows its error.
- `dti-clear`: the clear button sends `Cleared`, and the app empties both. It shows when either half is set, and never while disabled, loading or read-only.
- `dti-touched`: moving between the boxes or into the calendar doesn't mark the field touched. Leaving the field does (`data-touched` on the inputs and the group).

## How to get to it (user POV)

- `${URL}components/date-time-input`. Sources are in `site/showcase/date-time-input/examples/`.
  - "Controlled, joined by the app" (`DateTimeInputMeeting.ts`): `group "Meeting"` around `textbox "Meeting"` and `textbox "Meeting time"`, first `12/03/2026` and `10:30 AM`, with the text `Stored as 2026-12-03T10:30:00.000Z` above them, or `Nothing stored`. Days from November 26, 2026 to December 31, 2026.
  - "Sizes, 24-hour, status, loading, disabled and read-only" (`DateTimeInputStates.ts`): `Launch` shows `11/27/2026` and `21:15`. `Saving` (loading) and `Locked` are disabled, `Announced` is read-only, and all three show `9:15 PM`.
- `button "Open calendar"` opens `dialog "Choose date"`, and is named `Close calendar` while it is open. The page has five, so use `.first()` for Meeting's.
- Format: `LOCALE` in `src/locale.ts` is `en`, so dates show as `12/03/2026`, days are named `Friday, December 4, 2026`, and times show as `10:30 AM`. The example joins them in UTC. The dates are fixed in the example, so they don't drift with the clock.
- Browser test: `test/date-time-input.test.ts`, page `test/date-time-input-client/index.html`, with `?readonly`. It writes `date=<iso|none> time=<HH:mm|none>` to an `<output>`. `dateConstraints` and the month it opens on are `DateInput`'s, in `test/date-input.test.ts`.

## Driving it with Playwright CLI and inspect

Preconditions:

- `$B open "${URL}components/date-time-input"`. Each recipe reloads the page itself.

**Pick a day by keyboard.** Returns `["12/03/2026","10:30 AM","Thursday, December 3, 2026","Friday, December 4, 2026","Friday, December 11, 2026","Open calendar","12/11/2026","10:30 AM"]`: the first values, the focus on open and after ArrowRight and ArrowDown, the focus after Enter, then the new values.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const date = page.getByRole("textbox", { name: "Meeting", exact: true });
  const time = page.getByRole("textbox", { name: "Meeting time", exact: true });
  const dialog = page.getByRole("dialog", { name: "Choose date", exact: true });
  const focused = async (label) => { await page.waitForFunction((l) => document.activeElement?.ariaLabel === l, label, { timeout: 3000 }); return label; };
  const seen = [await date.inputValue(), await time.inputValue()];
  await page.getByRole("button", { name: "Open calendar", exact: true }).first().focus();
  await page.keyboard.press("Enter");
  await dialog.waitFor();
  seen.push(await focused("Thursday, December 3, 2026"));
  await page.keyboard.press("ArrowRight");
  seen.push(await focused("Friday, December 4, 2026"));
  await page.keyboard.press("ArrowDown");
  seen.push(await focused("Friday, December 11, 2026"));
  await page.keyboard.press("Enter");
  await dialog.waitFor({ state: "hidden" });
  seen.push(await focused("Open calendar"), await date.inputValue(), await time.inputValue());
  await page.getByText("Stored as 2026-12-11T10:30:00.000Z", { exact: true }).waitFor();
  return seen;
}'
```

**Dismiss three ways.** Returns `[["escape","Open calendar",1],["toggle","Open calendar",1],["outside",null,1]]`: the way, the focused element's name after it, and 1 when the stored value is unchanged. An outside press leaves focus where the press put it.

```sh
$B --raw run-code 'async (page) => {
  const dialog = page.getByRole("dialog", { name: "Choose date", exact: true });
  const ways = {
    escape: () => page.keyboard.press("Escape"),
    toggle: () => page.getByRole("button", { name: "Close calendar", exact: true }).click(),
    outside: () => page.getByRole("heading", { name: "DateTimeInput", exact: true, level: 1 }).click(),
  };
  const seen = [];
  for (const [way, dismiss] of Object.entries(ways)) {
    await page.reload();
    await page.getByRole("button", { name: "Open calendar", exact: true }).first().click();
    await dialog.waitFor();
    await page.waitForFunction(() => document.activeElement?.ariaLabel === "Thursday, December 3, 2026");
    await page.keyboard.press("ArrowRight");
    await page.waitForFunction(() => document.activeElement?.ariaLabel === "Friday, December 4, 2026");
    await dismiss();
    await dialog.waitFor({ state: "hidden" });
    if (way !== "outside") await page.waitForFunction(() => document.activeElement?.ariaLabel === "Open calendar");
    seen.push([way, await page.evaluate(() => document.activeElement.ariaLabel), await page.getByText("Stored as 2026-12-03T10:30:00.000Z", { exact: true }).count()]);
  }
  return seen;
}'
```

**Type each half.** Returns `[["12/07/2026","10:30 AM"],["12/07/2026","2:30 PM"],"someday","12/07/2026","teatime","2:30 PM","12/07/2026"]`: a typed day, a typed time, then nonsense in each after Enter and after Tab, and last a day past `max` after Enter.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const date = page.getByRole("textbox", { name: "Meeting", exact: true });
  const time = page.getByRole("textbox", { name: "Meeting time", exact: true });
  const stored = (iso) => page.getByText(`Stored as ${iso}:00.000Z`, { exact: true }).waitFor();
  const shows = async (box, value) => { const input = await box.elementHandle(); await page.waitForFunction(([i, v]) => i.value === v, [input, value], { timeout: 3000 }); return value; };
  const seen = [];
  for (const [box, text, iso] of [[date, "12/7/2026", "2026-12-07T10:30"], [time, "2:30 pm", "2026-12-07T14:30"]]) {
    await box.fill(text);
    await box.press("Enter");
    await stored(iso);
    seen.push([await date.inputValue(), await time.inputValue()]);
  }
  for (const [box, text, value] of [[date, "someday", "12/07/2026"], [time, "teatime", "2:30 PM"]]) {
    await box.fill(text);
    await box.press("Enter");
    await page.waitForTimeout(200);
    seen.push(await box.inputValue());
    await box.press("Tab");
    seen.push(await shows(box, value));
  }
  await date.fill("1/1/2027");
  await date.press("Enter");
  seen.push(await shows(date, "12/07/2026"));
  await stored("2026-12-07T14:30");
  return seen;
}'
```

**Break the app's rule, clear, then a time before a day.** Returns `[["7:00 PM","Choose a time from 8 AM to 6 PM","true","true"],["","",0,"Choose a day and a time"],["10:00 AM","Nothing stored",1],["12/07/2026","10:00 AM",null]]`: the refused time with the error and `aria-invalid` on both boxes, both boxes after Clear with the count of clear buttons, the time alone with its clear button, and the joined value.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const date = page.getByRole("textbox", { name: "Meeting", exact: true });
  const time = page.getByRole("textbox", { name: "Meeting time", exact: true });
  const clear = page.getByRole("button", { name: "Clear Meeting", exact: true });
  const error = page.getByRole("alert").filter({ hasText: "Choose a" });
  const nothing = page.getByText("Nothing stored", { exact: true });
  await time.fill("7:00 pm");
  await time.press("Enter");
  await nothing.waitFor();
  const seen = [[await time.inputValue(), await error.textContent(), await date.getAttribute("aria-invalid"), await time.getAttribute("aria-invalid")]];
  await clear.click();
  await clear.waitFor({ state: "detached" });
  seen.push([await date.inputValue(), await time.inputValue(), await clear.count(), await error.textContent()]);
  await time.fill("10:00 am");
  await time.press("Enter");
  await clear.waitFor();
  seen.push([await time.inputValue(), await nothing.textContent(), await clear.count()]);
  await date.fill("12/7/2026");
  await date.press("Enter");
  await page.getByText("Stored as 2026-12-07T10:00:00.000Z", { exact: true }).waitFor();
  seen.push([await date.inputValue(), await time.inputValue(), await date.getAttribute("aria-invalid")]);
  return seen;
}'
```

**Touched and read-only.** Returns `[false,true,0,"11/27/2026","9:15 PM",true]`: `data-touched` on Meeting after its time box and with its calendar open, then after an outside press, then for Announced the clear buttons, and the boxes and popover after a press on November 28.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const date = page.getByRole("textbox", { name: "Meeting", exact: true });
  const dialog = page.getByRole("dialog", { name: "Choose date", exact: true });
  const announced = page.getByRole("group", { name: "Announced", exact: true });
  const touched = () => date.evaluate((el) => el.hasAttribute("data-touched"));
  const inGrid = () => page.waitForFunction(() => document.activeElement?.closest("[role=grid]"));
  const seen = [];
  await date.click();
  await page.getByRole("textbox", { name: "Meeting time", exact: true }).click();
  await page.getByRole("button", { name: "Open calendar", exact: true }).first().click();
  await inGrid();
  seen.push(await touched());
  await page.getByRole("heading", { name: "DateTimeInput", exact: true, level: 1 }).click();
  await dialog.waitFor({ state: "hidden" });
  seen.push(await touched());
  seen.push(await announced.getByRole("button", { name: "Clear Announced", exact: true }).count());
  await announced.getByRole("button", { name: "Open calendar", exact: true }).click();
  await inGrid();
  await dialog.getByRole("button", { name: "Saturday, November 28, 2026", exact: true }).click();
  seen.push(await announced.getByRole("textbox", { name: "Announced", exact: true }).inputValue(), await announced.getByRole("textbox", { name: "Announced time", exact: true }).inputValue(), await dialog.isVisible());
  return seen;
}'
```

- **Read the messages.** `list_entries` with `"filter":"messages"` and `"limit":100` shows these rows. The paths nest, so match on the end of each path.
  - `DateTimeInputMeeting[]/AstryxDateInput[]`, the holder it shares with `DateInput`: `RequestedOpenDateInput`, `PickedDateInput` and `RequestedCloseDateInput`. Under it, `DatePicker[]` logs `ClickedTrigger`, `PickedCalendar` and `Dismissed`.
  - `AstryxDateInput[]/DatePicker[]/DateField[]/Calendar[]`: `FocusedDay`, one `PressedKey` per arrow, and `ClickedDay` for Enter.
  - The same path plus `/TimeField[]`: `UpdatedInput` and `PressedEnter` for the time box. `/TimeField[]/Field[]`: `FocusedControl` and `BlurredControl` for the whole field.
  - `DateTimeInputMeeting[]` (the app): `PickedDate`, `CommittedTime` and `ClearedMeeting`. The join is in its `update`.
- **Read the key.** `get_entry` on `PressedKey` shows `"move": "nextDay"` for ArrowRight and `"nextWeek"` for ArrowDown.
- **End state.** After the keyboard pick, `get_state` on `DateTimeInputMeeting[]` returns the `date` at midnight, the `time` `"10:30"` and the joined `start` `"2026-12-11T10:30:00.000Z"`, and on `AstryxDateInput[]` it returns `{"open": false, "month": "2026-12-01T00:00:00.000Z"}`.
- **Proof.** `$B screenshot --filename .verify/$RUN/date-time-input.png`, plus the `list_entries`, `get_entry` and `get_state` JSON.
- **Regression.** `vp test run test/date-time-input.test.ts`, 3 cases. Add the bug's journey as a new case before the fix.
- **Look.** `vp run parity --only DateTimeInput`: 29 cases. `date-time-input-clear`, `-disabled-value`, `-value`, `-value-12h` and `-value-24h-seconds` differ as expected, because the kit shows a numeric date where Astryx shows a long one, and `-time-focus-visible` because the hint is the kit's pattern.

## Gotchas

- **Observed: the calendar can reopen away from the selected day.** Open it, press ArrowRight to December 4, press Escape, type `12/21/2026` and Enter, then open it again. Focus is on December 4, not on the selected December 21. The kit's `Calendar` keeps its `focusedDay` while the month stays the same. This recipe returns `["Friday, December 4, 2026",1]` while that holds. Reload between journeys that depend on the first focus.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const date = page.getByRole("textbox", { name: "Meeting", exact: true });
  const open = page.getByRole("button", { name: "Open calendar", exact: true }).first();
  const dialog = page.getByRole("dialog", { name: "Choose date", exact: true });
  const focused = async (label) => { await page.waitForFunction((l) => document.activeElement?.ariaLabel === l, label, { timeout: 3000 }); return label; };
  await open.click();
  await dialog.waitFor();
  await focused("Thursday, December 3, 2026");
  await page.keyboard.press("ArrowRight");
  await focused("Friday, December 4, 2026");
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  await date.fill("12/21/2026");
  await date.press("Enter");
  await page.getByText("Stored as 2026-12-21T10:30:00.000Z", { exact: true }).waitFor();
  await open.click();
  await dialog.waitFor();
  return [await focused("Friday, December 4, 2026"), await dialog.getByRole("gridcell", { name: "Monday, December 21, 2026", exact: true, selected: true }).count()];
}'
```

- **Observed bug: clearing loses focus.** After Clear Meeting, `document.activeElement` is `body`. Astryx's `handleClear` moves focus to the date input.
- Emptying either box sends null for that half and leaves the other.
- The empty time box shows the kit's pattern, `hh:mm am`, while focus is anywhere in the field, since the group's field can't tell which box has it.
- A day out of range reverts on Enter, with no error.
- The calendar moves focus on an animation frame. Wait for the focused day before you press an arrow.
- The behavior comes from the kit's `DatePicker` and `TimeField` (`node_modules/effect/src/ui/kit/DatePicker.ts` and `TimeField.ts`, whose JSDoc documents it). The look and the clear button are the port's, in `src/DateTimeInput.ts`; joining the halves and any rule on the time are the app's. Don't edit `node_modules`.
