# DateTimeInput

A date box with a calendar popover and a time box, side by side under one label. Both edit one value: a new day keeps the time, and a new time keeps the day. A time typed while the field is empty stays until a day joins it, with the error `Enter a date` once the user presses Enter in the time box or leaves the field.

## Sub-features

- `dti-pick`: from the keyboard, the calendar opens on the selected day, the arrows move, Enter picks, the time stays, and focus returns to the calendar button.
- `dti-dismiss`: Escape, the calendar button and an outside press each close the calendar and change nothing.
- `dti-type`: a typed day or time, or an arrow in the time box, updates its half of the value. An arrow steps the typed time, or else the value's.
- `dti-bounds`: `min` and `max` limit the days, typed or picked, and limit the times on their own days. A picked day takes a refused time that it allows. Any other refused time stays refused.
- `dti-form`: in a form, Enter commits a typed day and the next Enter submits. A refused day submits no form that uses the browser's checks. In a `novalidate` one, such as the kit's `Form`, Enter is held but a submit button submits, while the app still holds the old value. A refused time does the same, but a valid typed time submits on the first Enter. `onEntryErrorChange` tells the app what a box shows and the value lacks, so the app can hold that submit. `test/date-fields.test.ts` and `test/time-input-form.test.ts` prove the forms, and `test/text-entry.test.ts` the event.
- `dti-empty`: clearing empties both boxes and moves focus to the date box. An emptied time box alone is refused. A time typed first stays, refused for its missing day, and holds the form until a day joins it or the box is emptied. Its error shows after Enter in the time box or once focus leaves the whole field, and not while focus is in the date box or the calendar. A day alone takes `now`.

## How to get to it (user POV)

- `${URL}components/date-time-input`. Sources are in `site/showcase/date-time-input/examples/`.
  - "Controlled, within a window" (`DateTimeInputMeeting.ts`): `textbox "Meeting"` and `textbox "Meeting time"`, first `12/03/2026` and `10:30 AM`, with the text `Stored as 2026-12-03T10:30:00.000Z` under them. Days from November 26, 2026 to December 31, 2026, times to 5 PM on the last day, 15-minute steps, `now` 09:00.
  - "A form that holds its submit" (`DateTimeInputForm.ts`): the kit's `Form` around `textbox "Delivery"` and `textbox "Delivery time"`, first `12/03/2026` and `10:30 AM`, `button "Save"`, and a `status` that reads `Not saved yet`.
  - "Sizes, 24-hour, status, loading and disabled" (`DateTimeInputStates.ts`): `Launch` shows `11/27/2026` and `21:15`. `Saving` (loading, and read-only) and `Locked` (disabled) show `9:15 PM`.
- `button "Open calendar"` opens `dialog "Choose date"`, and is named `Close calendar` while it is open. The page has five, so use `.first()` for Meeting's.
- Format: `LOCALE` in `src/locale.ts` is `en`, so dates show as `12/03/2026`, days are named `Friday, December 4, 2026`, and times show as `10:30 AM`. The value is stored in UTC. The dates are fixed in the example, so they don't drift with the clock.
- Browser test: `test/date-time-input.test.ts`, page `test/date-time-input-client/index.html`, with `?weekdays` for `dateConstraints` and `?unbounded` for no `min` or `max`. It writes `value=<YYYY-MM-DDTHH:mm|none> below=<count>` to an `<output>`. `test/date-fields.test.ts`, page `test/date-fields-client/index.html` (`?field=date|date-time|date-range|calendar`, `&place=form|novalidate|dialog`), covers the date fields in a form and a dialog. It writes `value=<date> submits=[posts=<start> holds=<date>; …]` to an `<output>`.

## Driving it with Playwright CLI and inspect

Preconditions:

- `$B open "${URL}components/date-time-input"`. Each recipe reloads the page itself.

**Pick a day by keyboard.** Returns `["12/03/2026","10:30 AM","Thursday, December 3, 2026, selected","Friday, December 4, 2026","Friday, December 11, 2026","Open calendar","12/11/2026","10:30 AM"]`: the first values, the focus on open and after ArrowRight and ArrowDown, the focus after Enter, then the new values.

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
  seen.push(await focused("Thursday, December 3, 2026, selected"));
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
    await page.waitForFunction(() => document.activeElement?.ariaLabel === "Thursday, December 3, 2026, selected");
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

**Reopen on the selected day.** Returns `["Monday, December 21, 2026, selected",1]`: after December 4 had focus and `12/21/2026` was typed, the calendar opens on December 21.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const date = page.getByRole("textbox", { name: "Meeting", exact: true });
  const open = page.getByRole("button", { name: "Open calendar", exact: true }).first();
  const dialog = page.getByRole("dialog", { name: "Choose date", exact: true });
  const focused = async (label) => { await page.waitForFunction((l) => document.activeElement?.ariaLabel === l, label, { timeout: 3000 }); return label; };
  await open.click();
  await dialog.waitFor();
  await focused("Thursday, December 3, 2026, selected");
  await page.keyboard.press("ArrowRight");
  await focused("Friday, December 4, 2026");
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  await date.fill("12/21/2026");
  await date.press("Enter");
  await page.getByText("Stored as 2026-12-21T10:30:00.000Z", { exact: true }).waitFor();
  await open.click();
  await dialog.waitFor();
  return [await focused("Monday, December 21, 2026, selected"), await dialog.getByRole("button", { name: "Monday, December 21, 2026, selected", exact: true }).count()];
}'
```

**Page away, then reopen.** Returns `["Saturday, November 28, 2026","Saturday, November 28, 2026"]`: in "Launch", after paging to December by PageDown and by the button, the next opening focuses November 27, and ArrowRight moves on from it.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const toggle = page.getByRole("button", { name: "Open calendar", exact: true }).nth(2);
  const dialog = page.getByRole("dialog", { name: "Choose date", exact: true });
  const focused = (label) => page.waitForFunction((l) => document.activeElement?.getAttribute("aria-label") === l, label, { timeout: 3000 });
  const out = [];
  for (const next of [() => page.keyboard.press("PageDown"), () => dialog.getByRole("button", { name: "Next month", exact: true }).click()]) {
    await toggle.click();
    await focused("Friday, November 27, 2026, selected");
    await next();
    await dialog.getByRole("grid", { name: "December 2026", exact: true }).waitFor();
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    await toggle.click();
    await focused("Friday, November 27, 2026, selected");
    await page.keyboard.press("ArrowRight");
    await focused("Saturday, November 28, 2026");
    out.push(await page.evaluate(() => document.activeElement.getAttribute("aria-label")));
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
  }
  return out;
}'
```

**Page to the last month allowed.** Returns `["Previous month","true","closed"]`: the focused control once the button reaches the month that holds `min`, its `aria-disabled`, and the popover after Escape.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const dialog = page.getByRole("dialog", { name: "Choose date", exact: true });
  const previous = dialog.getByRole("button", { name: "Previous month", exact: true });
  await page.getByRole("button", { name: "Open calendar", exact: true }).first().click();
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

**Type a date, then press at once.** Returns `["Friday, November 27, 2026, selected","closed"]`: the focused day after a date in another month is typed and the calendar button gets a 0 ms press, then the popover after Escape.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const dialog = page.getByRole("dialog", { name: "Choose date", exact: true });
  await page.getByRole("textbox", { name: "Meeting", exact: true }).fill("11/27/2026");
  await page.getByRole("button", { name: "Open calendar", exact: true }).first().click();
  await dialog.waitFor();
  await page.waitForTimeout(400);
  const focus = await page.evaluate(() => document.activeElement.getAttribute("aria-label") ?? document.activeElement.tagName);
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  return [focus, "closed"];
}'
```

**Type and step each half.** Returns `[["12/03/2026","2:30 PM"],["12/07/2026","2:45 PM"],["12/07/2026","6:00 PM"],["12/07/2026","2:15 PM"]]`. The second pair follows ArrowUp in the time box, then a typed day. The third shows that 6 PM is allowed on a day before the last. The fourth follows a typed `2:00 pm`, ArrowUp and Tab: the step leaves from the typed time.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const date = page.getByRole("textbox", { name: "Meeting", exact: true });
  const time = page.getByRole("textbox", { name: "Meeting time", exact: true });
  const stored = (iso) => page.getByText(`Stored as ${iso}:00.000Z`, { exact: true }).waitFor();
  const seen = [];
  const commit = async (field, text, iso) => {
    await field.fill(text);
    await field.press("Enter");
    await stored(iso);
    seen.push([await date.inputValue(), await time.inputValue()]);
  };
  await commit(time, "2:30 pm", "2026-12-03T14:30");
  await time.press("ArrowUp");
  await stored("2026-12-03T14:45");
  await commit(date, "12/7/2026", "2026-12-07T14:45");
  await commit(time, "18:00", "2026-12-07T18:00");
  await time.fill("2:00 pm");
  await time.press("ArrowUp");
  await stored("2026-12-07T14:15");
  await time.press("Tab");
  await page.waitForTimeout(200);
  await stored("2026-12-07T14:15");
  seen.push([await date.inputValue(), await time.inputValue()]);
  return seen;
}'
```

**Bounds.** Returns `["5:00 PM","6:00 pm","true",null,"4:45 PM","1/1/2027","true","11/25/2026","true",true,true]`. Moving 6 PM to the last day clamps it to 5 PM, and typing 6 PM there stays in the time box, invalid, with the alert `Invalid time`; the date box isn't marked. ArrowUp at 5 PM is refused, so ArrowDown gives 4:45 PM. Days past `max` and before `min` stay in the date box, invalid, with the alert `Enter a date from 11/26/2026 to 12/31/2026`. The last two say that Next month and January 1 are disabled.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const date = page.getByRole("textbox", { name: "Meeting", exact: true });
  const time = page.getByRole("textbox", { name: "Meeting time", exact: true });
  const stored = (iso) => page.getByText(`Stored as ${iso}:00.000Z`, { exact: true }).waitFor();
  const seen = [];
  await time.fill("6:00 pm");
  await time.press("Enter");
  await stored("2026-12-03T18:00");
  await date.fill("12/31/2026");
  await date.press("Enter");
  await stored("2026-12-31T17:00");
  seen.push(await time.inputValue());
  await time.fill("6:00 pm");
  await time.press("Enter");
  await page.getByRole("alert").getByText("Invalid time", { exact: true }).waitFor();
  seen.push(await time.inputValue(), await time.getAttribute("aria-invalid"), await date.getAttribute("aria-invalid"));
  await time.press("ArrowUp");
  await time.press("ArrowDown");
  await stored("2026-12-31T16:45");
  seen.push(await time.inputValue());
  for (const text of ["1/1/2027", "11/25/2026"]) {
    await date.fill(text);
    await date.press("Enter");
    await page.getByRole("alert").getByText("Enter a date from 11/26/2026 to 12/31/2026", { exact: true }).waitFor();
    seen.push(await date.inputValue(), await date.getAttribute("aria-invalid"));
  }
  await page.getByRole("button", { name: "Open calendar", exact: true }).first().click();
  const dialog = page.getByRole("dialog", { name: "Choose date", exact: true });
  await dialog.waitFor();
  seen.push(await dialog.getByRole("button", { name: "Next month", exact: true }).isDisabled(), await dialog.getByRole("button", { name: "Friday, January 1, 2027", exact: true }).isDisabled());
  return seen;
}'
```

**Clear, then join a time and a day.** Returns `[["","","true",true],["2:30 PM","Enter a date","true",null],["12/07/2026","2:30 PM",null],"9:00 AM"]`: both boxes empty and invalid with focus on the date, the waiting time with its error, the joined value, then the time a day alone takes.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const date = page.getByRole("textbox", { name: "Meeting", exact: true });
  const time = page.getByRole("textbox", { name: "Meeting time", exact: true });
  const error = page.getByText("Choose when the meeting starts", { exact: true });
  const clear = page.getByRole("button", { name: "Clear Meeting", exact: true });
  await clear.click();
  await error.waitFor();
  const seen = [[await date.inputValue(), await time.inputValue(), await date.getAttribute("aria-invalid"), await date.evaluate((el) => el === document.activeElement)]];
  await time.fill("2:30 pm");
  await time.press("Enter");
  const alert = page.getByRole("alert").filter({ hasText: "Enter a date" });
  await alert.waitFor();
  seen.push([await time.inputValue(), await alert.textContent(), await date.getAttribute("aria-invalid"), await page.getByRole("textbox", { name: "Delivery time", exact: true }).getAttribute("aria-invalid")]);
  await date.fill("12/7/2026");
  await date.press("Enter");
  await page.getByText("Stored as 2026-12-07T14:30:00.000Z", { exact: true }).waitFor();
  seen.push([await date.inputValue(), await time.inputValue(), await date.getAttribute("aria-invalid")]);
  await clear.click();
  await error.waitFor();
  await date.fill("12/7/2026");
  await date.press("Enter");
  await page.getByText("Stored as 2026-12-07T09:00:00.000Z", { exact: true }).waitFor();
  seen.push(await time.inputValue());
  return seen;
}'
```

**Empty the time.** Returns `[["","true",true],["12/07/2026","","true"],["11:00 AM",null]]`: the emptied time box after Tab with its alert `Enter a time`, still empty after another day is typed, then valid once a time is typed.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const date = page.getByRole("textbox", { name: "Meeting", exact: true });
  const time = page.getByRole("textbox", { name: "Meeting time", exact: true });
  const stored = (iso) => page.getByText(`Stored as ${iso}:00.000Z`, { exact: true }).waitFor();
  await stored("2026-12-03T10:30");
  await time.fill("");
  await time.press("Tab");
  const alert = page.getByRole("alert").filter({ hasText: "Enter a time" });
  await alert.waitFor();
  const seen = [[await time.inputValue(), await time.getAttribute("aria-invalid"), await alert.isVisible()]];
  await date.fill("12/7/2026");
  await date.press("Enter");
  await stored("2026-12-07T10:30");
  seen.push([await date.inputValue(), await time.inputValue(), await time.getAttribute("aria-invalid")]);
  await time.fill("11:00 am");
  await time.press("Enter");
  await stored("2026-12-07T11:00");
  seen.push([await time.inputValue(), await time.getAttribute("aria-invalid")]);
  return seen;
}'
```

**Pick a day that allows a refused time.** Returns `[["6:00 pm","Invalid time"],["12/30/2026","6:00 PM",null]]`: 6 PM refused on the last day, then taken with the day before.

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const date = page.getByRole("textbox", { name: "Meeting", exact: true });
  const time = page.getByRole("textbox", { name: "Meeting time", exact: true });
  const stored = (iso) => page.getByText(`Stored as ${iso}:00.000Z`, { exact: true }).waitFor();
  await date.fill("12/31/2026");
  await date.press("Enter");
  await stored("2026-12-31T10:30");
  await time.fill("6:00 pm");
  await time.press("Tab");
  const alert = page.getByRole("alert").filter({ hasText: "Invalid time" });
  await alert.waitFor();
  const seen = [[await time.inputValue(), await alert.textContent()]];
  await date.fill("12/30/2026");
  await date.press("Enter");
  await stored("2026-12-30T18:00");
  seen.push([await date.inputValue(), await time.inputValue(), await time.getAttribute("aria-invalid")]);
  return seen;
}'
```

**Hold a submit.** Returns `["Not saved: check the time of the delivery","soon","Saved 2026-12-03T11:00:00.000Z"]`: one press on Save over unreadable text, which stays, then one after a typed time. Tab leaves the box first, as the message that shows moves Save, and a press that began before it is lost (#286).

```sh
$B --raw run-code 'async (page) => {
  await page.reload();
  const time = page.getByRole("textbox", { name: "Delivery time", exact: true });
  const save = page.getByRole("button", { name: "Save", exact: true });
  const status = page.getByRole("status").filter({ hasText: /saved/iu });
  await time.fill("soon");
  await time.press("Tab");
  await save.click();
  await status.filter({ hasText: "check" }).waitFor();
  const seen = [await status.textContent(), await time.inputValue()];
  await time.fill("11:00 am");
  await save.click();
  await status.filter({ hasText: "2026" }).waitFor();
  seen.push(await status.textContent());
  return seen;
}'
```

- **Read the messages.** `list_entries` with `"filter":"messages"` and `"limit":100` shows these rows. The paths nest, so match on the end of each path.
  - `DateTimeInputMeeting[]/AstryxDateTimeInput[]/AstryxDateEntry[]/DateField[]/DatePicker[]`: `ClickedTrigger` on open, `PickedCalendar` on a pick, and `Dismissed` on Escape.
  - `AstryxDateTimeInput[]/AstryxDateEntry[]/DateField[]/DatePicker[]/DateField[]/Calendar[]`: `FocusedDay`, one `PressedKey` per arrow, and `ClickedDay` for Enter.
  - The same path plus `/TimeField[]`: `UpdatedInput` and `PressedEnter` for the time box.
  - `AstryxDateTimeInput[]` (the port): `RequestedOpenDateTimeInput`, `SettledMonthDateTimeInput`, `PickedDateDateTimeInput`, `RequestedCloseDateTimeInput`, and, for the time box, the messages that end in `TimeEntry`, such as `CommittedTimeEntry` and `SteppedTimeEntry`, as `TimeInput`'s. When the app changes `min`, `max` or a lock, the port's instance logs `ChangedLimitsDateTimeInput`, and `DrewPropsDateTimeInput` if that starts or ends an error. A changed error is the event `ChangedEntryError` on the message that caused it. Each change then logs `Picked` on `DateTimeInputMeeting[]`.
- **Read the key.** `get_entry` on `PressedKey` shows `"move": "nextDay"` for ArrowRight and `"nextWeek"` for ArrowDown. On `PickedDateDateTimeInput` it shows the picked `date` at midnight and the event `{"_tag": "Picked", "value": "2026-12-11T10:30:00.000Z"}`, which is where the day and the time join.
- **End state.** After the keyboard pick, `get_state` on `DateTimeInputMeeting[]` returns `{"value": "2026-12-11T10:30:00.000Z"}`, and on `AstryxDateTimeInput[]` it returns `{"open": false, "isOpening": false, "month": "2026-12-01T00:00:00.000Z", "timeEntry": {"isFocused": false, "text": {"_tag": "Stored"}}, "refused": null, "valueFromPickedDay": null, "reportedError": null}`.
- **Proof.** `$B screenshot --filename .verify/$RUN/date-time-input.png`, plus the `list_entries`, `get_entry` and `get_state` JSON.
- **Regression.** `vp test run test/date-time-input.test.ts test/date-fields.test.ts test/time-input-form.test.ts test/text-entry.test.ts`: 79 tests. Add the bug's journey as a new case before the fix.
- **Look.** `vp run parity --only DateTimeInput`: 30 cases. `date-time-input-clear`, `-disabled-value`, `-time-increment`, `-value`, `-value-12h` and `-value-24h-seconds` differ as expected, because the kit shows a numeric date where Astryx shows a long one.

## Gotchas

- While `readOnly` or `disabled`, the field hides refused text and shows its value. The text and its error come back after, unless the value changed. For a refused date, only another day counts: it survives a change to the time alone. `test/text-entry.test.ts` crosses what the box holds with what the app changes, and proves it.
- When the app's limits come to allow refused text, the text stays without its error, as `uncommitted` in `onEntryErrorChange`. Enter in the box, or leaving it, then commits it. Until then the browser's checks hold the form. The app's change never commits it.
- While loading, a box takes no edits, except over refused text: then it takes keys until that edit is committed or left.
- Emptying the date box clears the whole value, the time included. While there is a value, an emptied time box stays empty on Enter or blur, with the error `Enter a time`, and holds the form as a refused time does. A typed time, an arrow, the clear button, an emptied date box or a value the app sets removes the error; another day picked in the field doesn't. Astryx brings the old time back instead. Emptying a time that waits for a day drops it.
- While the popup is closed, the port gives the kit the month the next opening shows, not the Model's `month`. The kit takes that month from a Subscription, so the popup opens on `SettledMonthDateTimeInput`, which `RequestedOpenDateTimeInput` causes once `SyncedMonth` had its turn. A log with `FocusedDay`, `BlurredDay`, then `SyncedMonth` means that focus fell to the page's body, where arrows and Escape do nothing.
- A typed day `min`, `max` or `dateConstraints` refuses, or a time out of range, stays, with an error, until the next edit. A value the app sets also removes a refused time. When both boxes are refused, the date's message shows. Text that isn't a date or a time stays too, as `Invalid date` or `Invalid time`.
- The calendar moves focus on an animation frame. Wait for the focused day before you press an arrow.
- The behavior comes from the kit's `DatePicker` and `TimeField` (`node_modules/effect/src/ui/kit/DatePicker.ts` and `TimeField.ts`, whose JSDoc documents it). Joining the halves, the bounds, stepping and the refused time are the port's, in `src/DateTimeInput.ts`. Don't edit `node_modules`.
